import { createHashRouter, Navigate } from 'react-router';
import { resultRoutes } from '../app/routes';
import { AppShell } from '../components/AppShell';

/** The offline HTML report has no loading screen: it opens on the results, or on Files when they are held back. */
export const reportRouter = createHashRouter([{ element: <AppShell />, children: [{ path: '/', element: <Navigate to="/overview" replace /> }, ...resultRoutes] }]);
