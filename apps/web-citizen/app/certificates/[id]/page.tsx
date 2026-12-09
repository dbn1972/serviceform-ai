import { AppShell } from '@serviceform/ui-ux4g';
import type { Metadata } from 'next';
import { CertificateDetail } from '../../../components/CertificateDetail';
import { CitizenNav } from '../../../components/CitizenNav';
import { RequireCitizenSession } from '../../../components/RequireCitizenSession';

export const metadata: Metadata = { title: 'Application - ServiceForm AI - Citizen Portal' };

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell
      surface="citizen_web"
      title="Citizen Portal"
      environmentLabel="SAMPLE_LAB"
      nav={<CitizenNav />}
    >
      <RequireCitizenSession>
        <CertificateDetail id={id} />
      </RequireCitizenSession>
    </AppShell>
  );
}
