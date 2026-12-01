import { createHashRouter } from 'react-router';
import { AppShell } from '../components/AppShell';
import { LoadScreen } from '../screens/LoadScreen';
import { saveHtmlReport } from './saveHtml';
import { resultRoutes } from './routes';

export const router = createHashRouter([{ element: <AppShell saveHtml={saveHtmlReport} />, children: [{ path: '/', element: <LoadScreen /> }, ...resultRoutes] }]);
