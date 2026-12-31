// The only bridge between the app and the main process. It runs isolated from
// the app, which will only see what is passed to contextBridge.exposeInMainWorld().
// Nothing is needed yet: the database key will come through here (DKLBS-9).
export {};
