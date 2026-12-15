/* global cy, expect, it */
it('previews the public link by default without changing live voting access', () => {
  const admin = '/api/election/123/admin'
  const election = {
    ballot_design_finalized: true,
    election_id: '123',
    election_title: 'Board election',
    threshold_public_key: 'test-key',
    voters: [],
  }
  cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Admin', valid: true })
  cy.intercept('GET', `${admin}/get-server-decryption-key-status`, { server_has_private_key: true })
  cy.intercept('GET', `${admin}/load-admin`, { ...election, voter_applications_allowed: false })
  cy.intercept('POST', `${admin}/set-voter-applications-allowed`, { statusCode: 201 }).as('toggle')
  cy.visit('/admin/123/voters')
  cy.contains('section', 'Voter lists').contains('Pro feature').should('be.visible')
  cy.get('textarea').should('not.exist')
  cy.contains('strong', '50 votes per election').should('be.visible')
  cy.contains('Only approved votes will count toward the final results.').should('be.visible')
  const link = 'a[href$="/election/123/vote?auth=link"]'
  cy.get(link).should('be.visible')
  cy.get('canvas').should('be.visible')
  cy.viewport(375, 812)
  cy.document().then((doc) => expect(doc.getElementById('main-content')?.scrollWidth).to.be.at.most(375))
  cy.contains('button', 'Tap for fullscreen').click()
  cy.get('canvas').should('have.length', 2)
  cy.get('[aria-label="Close modal"]').click()

  cy.contains('label', 'Allow new voters to join via shareable link').click()
  cy.get(link).should('not.exist')
  cy.get('@toggle.all').should('have.length', 0)
})
