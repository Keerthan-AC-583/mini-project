import app from './app';
import { dataFileSync } from './services/dataFileSyncService';

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`🚀 Campus Connect API Server running on port ${PORT}`);
  console.log(`🎓 Dedicated exclusively to BMS College of Engineering (BMSCE)`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);

  // Ensure database records and dataset files are fully synchronized
  try {
    const syncResult = await dataFileSync.reconcileDatasetWithDb();
    console.log(`📁 Dataset File Sync Status: Active (users: ${syncResult.usersSynced}, profiles: ${syncResult.profilesSynced})`);
  } catch (err) {
    console.warn(`[DataFileSync] Startup sync warning:`, err);
  }
});
