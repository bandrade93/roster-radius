import { useState } from 'react';
import { Link } from 'react-router';
import type { DistrictReport, Population } from '@roster-radius/core';
import { vendorRows, type VendorRow } from '../app/overview';
import { Bar } from './Bar';
import { RangeValue } from './RangeValue';
import { Segmented } from './Segmented';
import { Table, type Column } from './Table';
import { Tag } from './Tag';
import styles from './VendorTable.module.css';

const POPULATIONS = [
  { value: 'students', label: 'Students' },
  { value: 'staff', label: 'Staff' },
] as const;

function columns(population: Population): readonly Column<VendorRow>[] {
  return [
    {
      key: 'vendor',
      header: 'Vendor',
      render: (v) => (
        <>
          <Link to={`/vendors/${encodeURIComponent(v.vendorId)}`} className={styles.strong}>
            {v.vendorId}
          </Link>
          <br />
          <span className={styles.muted}>
            {v.apps.join(', ')} · {v.channels.join(', ')}
          </span>
        </>
      ),
    },
    { key: 'people', header: population === 'students' ? 'Students' : 'Staff', align: 'right', render: (v) => <RangeValue range={v.people} /> },
    {
      key: 'score',
      header: 'Exposure score',
      render: (v) => (
        <div className={styles.score}>
          <span className={styles.scoreValue}>
            <RangeValue range={v.points} />
          </span>
          <Bar share={v.share} />
        </div>
      ),
    },
    { key: 'class', header: 'Most sensitive', render: (v) => (v.topClass ? <Tag>{v.topClass}</Tag> : '—') },
    { key: 'fields', header: 'Most sensitive data received', render: (v) => v.topFields.join(', ') },
  ];
}

/** Vendors ranked by exposure, for students or for staff. */
export function VendorTable({ report }: { readonly report: DistrictReport }) {
  const [population, setPopulation] = useState<Population>('students');
  const rows = vendorRows(report, population);

  return (
    <>
      <Segmented label="Show vendors by" options={POPULATIONS} value={population} onChange={setPopulation} />
      {rows.length === 0 ? (
        <p className={styles.muted}>No vendor receives {population} data.</p>
      ) : (
        <Table caption={`Vendors by exposure, ${population}`} columns={columns(population)} rows={rows} rowKey={(v) => v.vendorId} minWidth={900} />
      )}
    </>
  );
}
