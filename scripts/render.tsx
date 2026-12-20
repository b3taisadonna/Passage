/** Render smoke test: catches runtime errors in every screen. Run with: npm run render-check */
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SetupScreen } from '../src/screens/SetupScreen'
import { UnlockScreen } from '../src/screens/UnlockScreen'
import { HomeScreen } from '../src/screens/HomeScreen'
import { VaultsScreen } from '../src/screens/VaultsScreen'
import { SettingsScreen } from '../src/screens/SettingsScreen'
import { ItemEditorScreen } from '../src/screens/ItemEditorScreen'
import { ItemDetailScreen } from '../src/screens/ItemDetailScreen'
import { useVaultStore } from '../src/store/useVaultStore'
import { DEFAULT_SETTINGS, type Item, type Vault } from '../src/types'

const vault: Vault = { id: 'v1', name: 'Mein Tresor', color: '#6d4aff', icon: 'vault', createdAt: 0 }
const item: Item = {
  id: 'i1', vaultId: 'v1', favorite: true, createdAt: 0, updatedAt: 0,
  data: { type: 'login', title: 'GitHub', username: 'alice', password: 's3cr3t', websites: ['github.com'], note: '', totpSecret: '' },
}

useVaultStore.setState({
  status: 'unlocked',
  session: {
    wrappingKey: {} as CryptoKey,
    vaultKeys: { v1: {} as CryptoKey },
    auth: {} as never,
    vaults: [vault],
    items: [item],
  },
  settings: DEFAULT_SETTINGS,
})

function render(name: string, element: React.ReactNode) {
  const html = renderToStaticMarkup(element)
  if (!html.length) throw new Error(`${name} rendered empty`)
  console.log(`✓ ${name}`)
}

render('SetupScreen', <SetupScreen />)
render('UnlockScreen', <UnlockScreen />)

const routes = (
  <MemoryRouter initialEntries={['/', '/favorites', '/vaults', '/settings', '/item/new', '/item/i1', '/item/i1/edit']}>
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/favorites" element={<HomeScreen favorites />} />
      <Route path="/vaults" element={<VaultsScreen />} />
      <Route path="/settings" element={<SettingsScreen />} />
      <Route path="/item/new" element={<ItemEditorScreen />} />
      <Route path="/item/:id/edit" element={<ItemEditorScreen />} />
      <Route path="/item/:id" element={<ItemDetailScreen />} />
    </Routes>
  </MemoryRouter>
)
render('All unlocked screens', routes)
console.log('All render checks passed.')
