import { Link } from 'react-router';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';

export function NotFoundScreen() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Card>
        <p>There is nothing at this address. It may be a vendor that is not in these results.</p>
        <p>
          <Link to="/overview">Go to the overview</Link>
        </p>
      </Card>
    </>
  );
}
