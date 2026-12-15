import { NextApiRequest, NextApiResponse } from 'next'
import { default_ballot_design } from 'src/admin/BallotDesign/default-ballot-design'
import { isProAdmin } from 'src/admin/isProAdmin'

import { firebase } from './_services'
import { mintServerEncryptionKey } from './election/mint-server-encryption-key'
import { checkJwt } from './validate-admin-jwt'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  // Confirm they're a valid admin
  const jwt = await checkJwt(req, res)
  if (!jwt.valid) return

  const isFree = !isProAdmin(jwt)

  // Create a new election
  const election_id = Number(new Date()).toString()
  const election = firebase.firestore().collection('elections').doc(election_id)

  await election.set({
    ballot_design: default_ballot_design,
    created_at: new Date(),
    creator: jwt.email,
    election_manager: jwt.name,
    election_title: req.body.election_title,
    num_invalidated_votes: 0,
    num_voters: 0,
    num_votes: 0,
    voter_applications_allowed: isFree, // free = always on, Pro = default off
  })

  // Free: mint server-only encryption key at create (skip Privacy busywork)
  if (isFree) await mintServerEncryptionKey(election_id)

  // Send back our new election_id
  return res.status(201).json({ election_id })
}
