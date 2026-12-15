/* global cy, it */
it('shows locked features and skips Privacy after finalizing in the Free preview', () => {
  cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Admin', valid: true })
  cy.intercept('GET', '/api/admin-elections-count', { election_count: 0 })
  cy.visit('/admin')
  cy.contains('section', 'In-Person Conventions').contains('a', 'Pro feature').should('be.visible')

  const admin = '/api/election/123/admin'
  const election = { election_id: '123', election_title: 'Board election', trustees: [], voters: [] }
  const privacy = 'a[href="/admin/123/privacy"]:visible'
  cy.intercept('GET', `${admin}/load-admin`, election).as('election')
  cy.intercept('POST', `${admin}/save-ballot-design`, { statusCode: 201 })
  cy.intercept('POST', `${admin}/finalize-ballot-design`, { statusCode: 201 }).as('finalize')
  cy.visit('/admin/123/privacy')
  cy.wait('@election')
  cy.contains('Each voter’s choices are private.').should('be.visible')
  cy.contains('Election unlocking key created').should('not.exist')
  cy.visit('/admin/123/ballot-design')
  cy.wait('@election')
  cy.get(privacy).find('input').should('be.checked')

  const finalized = { ...election, ballot_design_finalized: true, threshold_public_key: 'ab'.repeat(32) }
  cy.intercept('GET', `${admin}/load-admin`, finalized)
  cy.contains('a', 'Finalize').click()
  cy.wait('@finalize')
  cy.location('pathname', { timeout: 15000 }).should('eq', '/admin/123/voters')

  cy.get(privacy).click()
  cy.contains('Each voter’s choices are private.').should('be.visible')
  cy.contains('Election unlocking key created').should('be.visible')
  cy.get('#add-another').should('not.exist')
  const upgrade = 'mailto:help@siv.org?subject=SIV%20Privacy%20Protectors%20upgrade'
  cy.contains('a', 'Pro feature').should('have.attr', 'href', upgrade)
  cy.viewport(375, 812)
  cy.contains('code', finalized.threshold_public_key).should('be.visible')
  cy.window().then((win) => {
    cy.stub(win.navigator.clipboard, 'writeText').resolves().as('copy')
  })
  cy.get('[aria-label="Copy encryption address"]').click()
  cy.get('@copy').should('have.been.calledWith', finalized.threshold_public_key)
  cy.contains('[role="status"]', 'Copied').should('be.visible')
  cy.contains('a', 'Pro feature').should('be.visible')
})
