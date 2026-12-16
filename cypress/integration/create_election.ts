/// <reference types="cypress-mailslurp" />

/* global beforeEach, cy, Cypress, describe, expect, it */
import { MatchOptionFieldEnum, MatchOptionShouldEnum } from 'mailslurp-client'

// Pick a random election name
const election_name = 'test ' + String(Math.random()).slice(2, 10)

// Initializing now so we can re-use between tests
let election_id = ''
let observer_auth = ''
const voter_auth_tokens = []
const votes = ['Mint', 'Pistachio']

// 15 second timeout
Cypress.config('defaultCommandTimeout', 15_000)

describe('Can create an election', () => {
  beforeEach(() => {
    cy.setCookie('siv-jwt', Cypress.env('E2E_TESTER_ADMIN_JWT'))
  })

  it('Can log into /admin w/ jwt cookie', { retries: 3 }, () => {
    cy.visit('/admin')
    cy.get('#election-title').should('be.visible')
  })

  it('Can create new election', () => {
    cy.intercept('POST', '/api/create-election').as('create')
    cy.get('#election-title').type(election_name)
    cy.get('#election-title-save').click()
    cy.wait('@create').then(({ response }) => {
      expect(response.statusCode).to.eq(201)
      election_id = response.body.election_id
      cy.location('pathname').should('eq', `/admin/${election_id}/ballot-design`)
      cy.contains('#admin-headerbar button', election_name).should('be.visible')
      cy.contains('#admin-headerbar', `ID: ${election_id}`).should('be.visible')
    })
  })

  it('Can edit ballot design in Wizard and JSON modes', () => {
    cy.contains('label', 'Question Title:').next().find('input').clear().type('Favorite flavor?')
    cy.contains('span', /^JSON$/).click()
    cy.intercept('POST', '**/admin/save-ballot-design', (req) => {
      if (req.body.ballot_design.includes('Mint')) req.alias = 'saveMint'
    })
    cy.get('.cm-content')
      .should('contain', 'Favorite flavor?')
      .then(($editor) => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', $editor.text().replace('Chocolate', 'Mint'))
        cy.wrap($editor).type('{selectall}').trigger('paste', { clipboardData })
      })
    cy.wait('@saveMint').its('response.statusCode').should('eq', 201)
    cy.contains('span', /^Wizard$/).click()
    cy.get('input[value="Mint"]').should('be.visible')
  })

  it('Can finalize ballot design', () => {
    cy.contains('a', 'Finalize').click()
    cy.location('pathname').should('eq', `/admin/${election_id}/privacy`)
    cy.contains('h2', 'Privacy Protectors').should('be.visible')
    cy.get('.sidebar [aria-label="Ballot Design complete"]').should('be.visible')
  })

  const mailslurp_address = '1401ca7a-7e21-4ce6-b1ca-0188b65f81ea@mailslurp.com'
  it('Can add a Privacy Protector for keygen', () => {
    // Add an email address
    cy.get('input[type="text"]').first().type(mailslurp_address)

    // Click invite button
    cy.contains('Finalize & Send Invitation').click()
  })

  it('Can receive Privacy Protector invitation email', () => {
    const inboxId = mailslurp_address.split('@')[0]

    // Look for email invitation
    cy.mailslurp()
      .then((mailslurp) =>
        mailslurp.waitController.waitForMatchingFirstEmail({
          inboxId,
          matchOptions: {
            matches: [
              {
                field: MatchOptionFieldEnum.SUBJECT,
                should: MatchOptionShouldEnum.CONTAIN,
                value: election_name,
              },
            ],
          },
          timeout: 30_000,
        }),
      )
      .then((email) => {
        // Extract observer's auth token
        const match = email.body.match(/\?auth=[a-f0-9]{10}/)[0]
        observer_auth = match.split('=')[1]

        // Could we find a 10 char auth token?
        expect(observer_auth).to.exist.and.lengthOf(10)
      })
  })

  it('Can run Privacy Protector keygen process', () => {
    // Open observer tab,
    cy.visit(`/election/${election_id}/observer?auth=${observer_auth}`)

      //look for success message
      .contains('Which ✅ matches plaintext.')

    // Return to admin UI
    cy.visit(`/admin/${election_id}/privacy`)
    cy.contains('The Privacy Protectors completed the Pre-Election setup.')

    // Save the observer's new private key, for later decryption
    cy.saveLocalStorage()

    cy.get('.sidebar [aria-label="Privacy complete"]').should('be.visible')
  })

  it('Can add voters', () => {
    // Switch to voter tab
    cy.get('.sidebar').contains('Voters').click()

    cy.get('.cm-content').should('have.focus').type('test1@siv.org{enter}test2@siv.org')

    // Hit Save button
    cy.get('#main-content').contains('Save').click()

    // Expect table to have added 2 voters
    cy.get('#main-content table > tbody > tr').should('have.length', 2)

    // We'll extract the voter auth tokens directly, rather than sending emails

    // First we need to unmask them
    cy.contains('th', 'auth token').click()

    // Then we can extract the auth tokens
    cy.contains('th', 'full').then(($header) => {
      cy.get('#main-content table tbody tr').each(($row) => {
        const token = $row.children().eq($header.index()).text()
        expect(token).to.match(/^[a-f0-9]{10}$/)
        voter_auth_tokens.push(token)
      })
    })
  })

  it('voters can cast votes', () => {
    // For each voter auth token:
    cy.wrap(voter_auth_tokens).each((token: string, index) => {
      // Visit 'Cast Vote' page
      cy.visit(`/election/${election_id}/vote`)

      cy.contains('label', 'Auth token')
        .parent()
        .find('input')
        .type(token + '{enter}', { log: false })
      cy.contains('Your Voter Authorization Token is valid.').should('exist')

      // Exercise both a listed option and a write-in on every run.
      if (index === 0) cy.contains('label', votes[index]).click()
      else cy.get('#vote-other').type(votes[index])

      // Submit vote
      cy.contains('a', 'Submit').click()

      // Confirm we were redirected to Submission page
      cy.contains('Submitted').should('exist')

      // Visit election status page, confirm row w/ voter auth token is present
      cy.visit(`/election/${election_id}`).contains(token).should('exist')
    })

    // Return to election admin page,
    cy.visit(`/admin/${election_id}/voters`)

    // Confirm both Voter rows are marked as voted
    cy.get('#main-content table > tbody > tr')
      .should('have.length', 2)
      .each((row) => cy.wrap(row).contains('✓').should('exist'))
  })

  it('Admin can begin unlocking votes', () => {
    // Find and click Unlock button
    cy.contains('a', 'Unlock 2 Votes').should('exist').click()

    // Expect "Waiting on message"
    cy.contains('Unlocking: Waiting on Privacy Protector').should('exist')
  })

  it('Privacy Protectors can shuffle', () => {
    // Restore observer's local storage snapshot from keygen
    cy.restoreLocalStorage()

    // Open observer tab,
    cy.visit(`/election/${election_id}/observer?auth=${observer_auth}`)

    // Switch to Shuffle tab
    cy.contains('After Election').should('exist').click()

    // Expect at least one of the 2 sets of 2 decryption proofs to be verified.
    cy.contains('2 of 2 Decryption Proofs verified').should('exist')
  })

  it('Final results published', () => {
    cy.visit(`/election/${election_id}`)

    // Expect 'Vote Totals' section to be present
    cy.contains('Vote Totals:').should('exist')

    // Expect our 2 votes to be present
    cy.wrap(votes).each((vote: string) => {
      cy.contains(vote).should('exist')
    })
  })

  it('Delete test election at the end to cleanup', () => {
    cy.request(`api/election/${election_id}/delete-test-election`).then((response) => {
      expect(response.status).to.eq(201)
    })
  })
})
