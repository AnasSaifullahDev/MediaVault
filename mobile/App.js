import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, BackHandler, Platform, SafeAreaView, StyleSheet, View, Text } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import * as SQLite from 'expo-sqlite'
import * as Sharing from 'expo-sharing'
import * as DocumentPicker from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import { WebView } from 'react-native-webview'
import content from './web-content'

export default function App() {
  const web = useRef(null)
  const pickingBackup = useRef(false)
  const [migration, setMigration] = useState(undefined)
  useEffect(() => {
    let active = true
    ;(async () => {
      let saved = null
      try {
        const db = await SQLite.openDatabaseAsync('mediavault.db')
        const table = await db.getFirstAsync("SELECT name FROM sqlite_master WHERE type='table' AND name='library'")
        if (table) saved = (await db.getFirstAsync('SELECT json FROM library WHERE id = 1'))?.json || null
      } catch (error) {
        console.warn('Could not read previous mobile library', error)
      }
      if (active) setMigration(saved)
    })()
    return () => { active = false }
  }, [])
  const source = useMemo(() => {
    if (migration === undefined) return null
    const seed = JSON.stringify(migration).replace(/</g, '\\u003c')
    const restore = `<script>try { if (localStorage.getItem('mediaEntries') === null && ${seed} !== null) localStorage.setItem('mediaEntries', ${seed}); } catch (_) {}</script>`
    return { html: content.replace('<script>', restore + '<script>'), baseUrl: 'https://mediavault.local/' }
  }, [migration])
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!web.current) return false
      web.current.injectJavaScript('window.__mediaVaultBack?.(); true;')
      return true
    })
    return () => listener.remove()
  }, [])
  async function message(event) {
    try {
      const data = JSON.parse(event.nativeEvent.data)
      if (data.type === 'exit') { BackHandler.exitApp(); return }
      if (data.type === 'import') {
        if (pickingBackup.current) return
        pickingBackup.current = true
        try {
          // Some Android file providers label JSON files as generic documents.
          const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
          if (result.canceled) return
          const text = await new File(result.assets[0].uri).text()
          const literal = JSON.stringify(text).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
          web.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('mediavault-native-import', { detail: ${literal} })); true;`)
        } finally {
          pickingBackup.current = false
        }
        return
      }
      if (data.type !== 'export' || typeof data.text !== 'string') return
      const file = new File(Paths.cache, `mediavault-backup-${Date.now()}.json`)
      file.create()
      await file.write(data.text)
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is unavailable.')
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export MediaVault backup' })
    } catch (error) {
      Alert.alert('MediaVault', String(error.message || error))
    }
  }
  return <SafeAreaView style={styles.root}>
    <StatusBar style="light" />
    {source ? <WebView ref={web} source={source} style={styles.web} originWhitelist={['https://mediavault.local', 'about:blank']}
      javaScriptEnabled domStorageEnabled scalesPageToFit={false} onMessage={message}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank' || request.url.startsWith('https://mediavault.local/')}
      setSupportMultipleWindows={false} /> :
      <View style={styles.loading}><Text style={styles.text}>Loading MediaVault…</Text></View>}
  </SafeAreaView>
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#08100c', paddingTop: Platform.OS === 'android' ? 28 : 0 },
  web: { flex: 1, backgroundColor: '#08100c' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { color: '#c2d3c8' },
})
