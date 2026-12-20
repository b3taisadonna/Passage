/** Smoke test for the encryption layer. Run with: npm run smoke */
import { setup, unlockWithPassword, unlockWithPin, persistItems, setPin, changeMasterPassword } from '../src/lib/vault'
import type { Item } from '../src/types'

const memory = new Map<string, string>()
;(globalThis as Record<string, unknown>).window = {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
    removeItem: (key: string) => void memory.delete(key),
  },
}

async function main() {
  const session = await setup('Corr3ct-Horse-Battery!', { pin: '1234', vaultName: 'Test' })
  const vaultId = session.vaults[0].id
  const item: Item = {
    id: 'item-1',
    vaultId,
    favorite: true,
    data: { type: 'login', title: 'GitHub', username: 'alice', password: 's3cr3t', websites: ['github.com'], note: 'geheim', totpSecret: '' },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await persistItems([item], session.vaultKeys)

  const stored = JSON.parse(memory.get('passage:items')!)
  if (JSON.stringify(stored).includes('s3cr3t')) throw new Error('Plaintext found in storage!')
  console.log('✓ Item data is encrypted at rest')

  const unlocked = await unlockWithPassword('Corr3ct-Horse-Battery!')
  if (unlocked.items.length !== 1 || unlocked.items[0].data.title !== 'GitHub') throw new Error('Password unlock failed')
  console.log('✓ Unlock with master password restores data')

  const pinUnlocked = await unlockWithPin('1234')
  if (pinUnlocked.items[0].data.password !== 's3cr3t') throw new Error('PIN unlock failed')
  console.log('✓ Unlock with PIN restores data')

  try {
    await unlockWithPassword('wrong')
    throw new Error('Wrong password was accepted')
  } catch (error) {
    if (error instanceof Error && error.message === 'Wrong password was accepted') throw error
  }
  console.log('✓ Wrong password is rejected')

  await setPin('7777', unlocked)
  const newSession = await unlockWithPassword('Corr3ct-Horse-Battery!')
  await changeMasterPassword('Corr3ct-Horse-Battery!', 'N3w-Master-Password!', newSession, true, '7777')
  const afterChange = await unlockWithPassword('N3w-Master-Password!')
  if (afterChange.items[0].data.password !== 's3cr3t') throw new Error('Password change lost data')
  const afterPin = await unlockWithPin('7777')
  if (afterPin.items.length !== 1) throw new Error('PIN after password change failed')
  console.log('✓ Password change re-wraps keys correctly')
}

main().then(() => console.log('All smoke tests passed.')).catch((error) => {
  console.error(error)
  process.exit(1)
})
