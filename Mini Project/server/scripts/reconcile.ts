// Standalone reconcile script — run with: npx ts-node scripts/reconcile.ts
// Syncs ALL database records to campus_connect_dataset/ CSV and JSON files
import { dataFileSync } from '../src/services/dataFileSyncService';
import { prisma } from '../src/prisma';

async function main() {
  console.log('[Reconcile] Starting full dataset reconciliation...');
  const result = await dataFileSync.reconcileDatasetWithDb(prisma);
  console.log('[Reconcile] Result:', JSON.stringify(result, null, 2));
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
