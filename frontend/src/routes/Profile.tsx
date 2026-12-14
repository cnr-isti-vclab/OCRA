import 'bootstrap/dist/css/bootstrap.min.css';
import { useEffect, useState } from 'react';
import { getCurrentUser } from '../backend';
import {
  deleteEchoesDigitalTwin,
  fetchEchoesHdts,
} from '../services/EchoesApi';
import type { EchoesHdtListItem } from '../types';
import EchoesHdtListWidget from '../shared/ui/EchoesHdtListWidget';
import { isEccchDebugOperationsEnabled } from '../config/appConfig';

/**
 * PROFILE ROUTE COMPONENT (Updated for Backend API)
 * 
 * This is a route component - a React component that gets rendered when
 * the user navigates to a specific URL (in this case: /profile).
 * 
 * BACKEND API INTEGRATION:
 * - Now fetches user data from backend API session endpoint
 * - Better security (tokens stored server-side only)
 * - Data is validated and served by backend database
 * - Session management handled by dedicated API service
 * 
 * Route components are just regular React components, but they:
 * 1. Are associated with a URL pattern in the router configuration
 * 2. Get rendered when that URL is accessed
 * 3. Can access route-related information via React Router hooks
 * 4. Handle the specific functionality for that page/view
 * 
 * This component demonstrates a common pattern for protected routes:
 * - It's wrapped by RequireAuth (authentication guard)
 * - It fetches data on mount using the backend API
 * - It displays user-specific information from the session
 */

export default function Profile() {
  const showEccchDebugOperations = isEccchDebugOperationsEnabled();
  type CurrentUserInfo = Awaited<ReturnType<typeof getCurrentUser>>;
  type OperationFeedback = {
    kind: 'success' | 'error';
    text: string;
  };

  const [info, setInfo] = useState<CurrentUserInfo>(null);
  const [error, setError] = useState<string | null>(null);
  const [actorUriCopyStatus, setActorUriCopyStatus] = useState('');
  const [echoesHdtItems, setEchoesHdtItems] = useState<EchoesHdtListItem[]>([]);
  const [echoesHdtListVisible, setEchoesHdtListVisible] = useState(false);
  const [echoesHdtListLoading, setEchoesHdtListLoading] = useState(false);
  const [echoesHdtListError, setEchoesHdtListError] = useState<string | null>(null);
  const [echoesDeleteUri, setEchoesDeleteUri] = useState('');
  const [echoesDeleteBusy, setEchoesDeleteBusy] = useState(false);
  const [echoesDeleteFeedback, setEchoesDeleteFeedback] = useState<OperationFeedback | null>(null);

  // useEffect runs after component mounts (when user navigates to /profile)
  // This is where we fetch user data from the database session
  useEffect(() => {
    (async () => {
      try {
        // Get current user from database session (no API call needed!)
        const currentUser = await getCurrentUser();
        if (currentUser) {
          setInfo(currentUser);
        } else {
          // This shouldn't happen due to RequireAuth guard, but handle gracefully
          setError('No user session found');
        }
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : 'Failed to get current user.');
      }
    })();
  }, []); // Empty dependency array means this runs once on mount

  async function copyActorUri(actorUri: string): Promise<void> {
    setActorUriCopyStatus('');
    try {
      await navigator.clipboard.writeText(actorUri);
      setActorUriCopyStatus('Copied');
    } catch {
      setActorUriCopyStatus('Could not copy. Select the URI to copy it manually.');
    }
  }

  async function loadEchoesHdtList(): Promise<void> {
    try {
      setEchoesHdtListLoading(true);
      setEchoesHdtListError(null);
      const items = await fetchEchoesHdts('');
      setEchoesHdtItems(items);
      setEchoesHdtListVisible(true);
    } catch (error: unknown) {
      setEchoesHdtItems([]);
      setEchoesHdtListVisible(true);
      setEchoesHdtListError(error instanceof Error ? error.message : 'Failed to list registered ECCCH HDTs.');
    } finally {
      setEchoesHdtListLoading(false);
    }
  }

  // @spike feature/eccch-delete-debug: remove after ECCCH delete is no longer needed in production
  async function deleteSelectedDigitalTwin(): Promise<void> {
    const trimmedDigitalTwinUri = echoesDeleteUri.trim();
    if (!trimmedDigitalTwinUri) {
      setEchoesDeleteFeedback({
        kind: 'error',
        text: 'Paste a Digital Twin URI before deleting it.',
      });
      return;
    }

    if (!window.confirm(`Delete Digital Twin "${trimmedDigitalTwinUri}" from ECCCH? This also removes every linked named graph before unregistering it.`)) {
      return;
    }

    try {
      setEchoesDeleteBusy(true);
      setEchoesDeleteFeedback(null);
      const result = await deleteEchoesDigitalTwin(trimmedDigitalTwinUri);
      setEchoesDeleteFeedback({
        kind: 'success',
        text: [
          result.message,
          result.deletedNamedGraphUris.length > 0
            ? `Deleted named graphs: ${result.deletedNamedGraphUris.join(', ')}.`
            : null,
          result.disconnectedProjectIds.length > 0
            ? `Local projects disconnected: ${result.disconnectedProjectIds.join(', ')}.`
            : null,
        ].filter(Boolean).join(' '),
      });
      await loadEchoesHdtList();
    } catch (error: unknown) {
      setEchoesDeleteFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete the Digital Twin.',
      });
    } finally {
      setEchoesDeleteBusy(false);
    }
  }

  const actorUri = info?.actorUri;

  return (
    <div className="container py-5">
      <h1 className="mb-4 text-dark">Profile</h1>
      {error && <div className="alert alert-danger">Error: {error}</div>}
      {info ? (
        <div className="card shadow-sm mb-4" style={{ maxWidth: 500 }}>
          <div className="card-body">
            <h2 className="h5 mb-3 text-secondary">User Information</h2>
            <ul className="list-group list-group-flush">
              <li className="list-group-item">
                <strong>Display Name:</strong> <span>{info.name ?? 'Not provided'}</span>
              </li>
              {info.username && (
                <li className="list-group-item">
                  <strong>Username:</strong> <span className="badge bg-info text-dark ms-2">{info.username}</span>
                </li>
              )}
              {(info.given_name || info.family_name || info.middle_name) && (
                <li className="list-group-item">
                  <strong>Login Name Components:</strong>
                  <ul className="mb-0 ps-3">
                    {info.given_name && (
                      <li><span className="text-muted">First:</span> {info.given_name}</li>
                    )}
                    {info.middle_name && (
                      <li><span className="text-muted">Middle:</span> {info.middle_name}</li>
                    )}
                    {info.family_name && (
                      <li><span className="text-muted">Last:</span> {info.family_name}</li>
                    )}
                  </ul>
                </li>
              )}
              <li className="list-group-item">
                <strong>Email:</strong> <span>{info.email ?? 'Not provided'}</span>
              </li>
              <li className="list-group-item">
                <strong>Actor URI:</strong>
                {actorUri ? (
                  <>
                    <span className="d-block font-monospace text-break">{actorUri}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary mt-2"
                      aria-label="Copy actor URI"
                      onClick={() => void copyActorUri(actorUri)}
                    >
                      Copy
                    </button>
                    <span className="small text-muted ms-2" role="status">{actorUriCopyStatus}</span>
                  </>
                ) : <span className="ms-2">Not available</span>}
              </li>
              <li className="list-group-item">
                <strong>Admin Status:</strong> <span className={`badge ms-2 ${info.sys_admin ? 'bg-success' : 'bg-secondary'}`}>{info.sys_admin ? 'System Administrator' : 'Regular User'}</span>
              </li>
                <li className="list-group-item">
                  <strong>Creator Privilege:</strong> <span className={`badge ms-2 ${info.sys_creator ? 'bg-primary' : 'bg-secondary'}`}>{info.sys_creator ? 'Creator' : 'No'}</span>
                </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="card p-4 text-center text-muted">Loading user information...</div>
      )}

      {showEccchDebugOperations ? (
      <div className="card shadow-sm" style={{ maxWidth: 720 }}>
        <div className="card-body">
          <h2 className="h5 mb-3 text-secondary">Temporary ECCCH Debug Operations</h2>
          {(info?.sys_admin || info?.sys_creator) ? (
            <EchoesHdtListWidget
              items={echoesHdtItems}
              loading={echoesHdtListLoading}
              error={echoesHdtListError}
              visible={echoesHdtListVisible}
              onRefresh={() => void loadEchoesHdtList()}
            />
          ) : null}

          {info?.sys_admin ? (
            <>
              <hr className="my-4" />
              <div className="border rounded-3 p-3" style={{ backgroundColor: '#fbe7e7' }}>
                <h3 className="h6 text-danger mb-2">Delete HDT</h3>
                <p className="text-muted small mb-3">
                  Development-only administrative helper. Deletes every ECCCH named graph linked to the selected Digital Twin, verifies the cleanup, then unregisters the Digital Twin and disconnects any local OCRA project still linked to it.
                </p>
                <label htmlFor="profile-echoes-delete-uri" className="form-label">
                  Digital Twin URI
                </label>
                <input
                  id="profile-echoes-delete-uri"
                  type="text"
                  className="form-control"
                  value={echoesDeleteUri}
                  onChange={(event) => setEchoesDeleteUri(event.target.value)}
                  disabled={echoesDeleteBusy}
                  placeholder="http://echoes-eccch.eu/HDT/..."
                />
                <div className="d-flex gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void deleteSelectedDigitalTwin()}
                    disabled={echoesDeleteBusy}
                  >
                    {echoesDeleteBusy ? 'Deleting...' : 'Delete HDT'}
                  </button>
                </div>
                {echoesDeleteFeedback ? (
                  <div
                    className={`alert mt-3 mb-0 ${
                      echoesDeleteFeedback.kind === 'error' ? 'alert-warning' : 'alert-success'
                    }`}
                  >
                    {echoesDeleteFeedback.text}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
      ) : null}
    </div>
  );
}
