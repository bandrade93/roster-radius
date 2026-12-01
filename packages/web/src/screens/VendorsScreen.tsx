import { useReport } from '../app/AnalysisContext';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { VendorTable } from '../components/VendorTable';
import { plural } from '../format/numbers';

export function VendorsScreen() {
  const report = useReport();

  return (
    <>
      <PageHeader title="Vendors">
        {plural(report.totals.vendors, 'vendor')} receive data from your district. Choose one to see its apps, the data it receives, its contracts and what a cut would change.
      </PageHeader>
      <Card title="Vendors by exposure" description="Each person counted once per vendor, with the weights of every field the vendor receives about them. Used to rank, not a probability of breach.">
        <VendorTable report={report} />
      </Card>
    </>
  );
}
