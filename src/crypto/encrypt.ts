import { G, Point } from './curve'
import { Cipher, Public_Key } from './shuffle'

export function encrypt(public_key: Public_Key, randomizer: bigint, message: Point): Cipher {
  // Calculate our encrypted message
  const shared_secret = public_key.multiply(randomizer)
  const encrypted = message.add(shared_secret)

  // This unlock factor lets someone with the decryption key reverse the encryption
  const lock = G.multiply(randomizer)

  return { encrypted, lock }
}
