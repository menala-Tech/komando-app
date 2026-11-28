/**
 * Trigger setup — jalankan sekali manual dari editor GAS setelah deploy.
 */

function setupTriggers() {
  // Hapus trigger lama dulu (idempoten)
  const triggers = ScriptApp.getProjectTriggers();
  for (const t of triggers) {
    ScriptApp.deleteTrigger(t);
  }

  // Backup & Purge bulanan — tanggal 1 pukul 02:00 WIB
  ScriptApp.newTrigger('backupAndPurgeBulanan')
    .timeBased()
    .onMonthDay(1)
    .atHour(2)
    .inTimezone('Asia/Jakarta')
    .create();

  // Rebuild Dashboard Cache — setiap jam
  ScriptApp.newTrigger('rebuildDashboardCache')
    .timeBased()
    .everyHours(1)
    .create();

  // Invalidate config cache tiap 10 menit (biar admin edit sheet cepat efek)
  ScriptApp.newTrigger('invalidateConfigCache_')
    .timeBased()
    .everyMinutes(10)
    .create();

  console.log('Triggers aktif:');
  ScriptApp.getProjectTriggers().forEach(t => {
    console.log('- ' + t.getHandlerFunction() + ' (' + t.getEventType() + ')');
  });
}

function listTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    console.log(t.getHandlerFunction(), t.getEventType(), t.getTriggerSource());
  });
}
