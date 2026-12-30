export function openBackupPicker(input) {
  if (window.ReactNativeWebView?.postMessage) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'import' }))
    return true
  }
  input?.click()
  return false
}
