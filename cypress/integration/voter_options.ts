/* global cy, describe, it */
describe('Voter invitation options', () => {
  it('lets free admins preview locked options without expanding them by default', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Test', plan: 'free', valid: true })
    cy.intercept('GET', '/api/election/123/admin/load-admin', {
      election_id: '123',
      election_title: 'Board',
      voter_applications_allowed: true,
    })
    cy.visit('/admin/123/voters')
    cy.contains('button', 'Additional Vote Invitation Options')
      .as('options')
      .should('have.attr', 'aria-expanded', 'false')
    cy.contains('Add new voters by email address').should('not.exist')
    cy.contains('a', 'Pro feature').should(
      'have.attr',
      'href',
      '/admin/upgrade?from=Additional%20Vote%20Invitation%20Options',
    )
    cy.get('#main-content canvas').should('be.visible')
    for (const [width, height] of [
      [1000, 660],
      [375, 812],
    ]) {
      cy.viewport(width, height)
      cy.get('#main-content').scrollTo('bottom', { ensureScrollable: false })
      cy.get('#main-content')
        .invoke('scrollTop')
        .then((top) => {
          // Click the padding without letting Cypress move the page.
          cy.get('@options').closest('section').click(8, 8, { scrollBehavior: false })
          cy.get('[inert] .cm-content').should('exist')
          cy.get('#main-content').should('have.prop', 'scrollTop', top)
        })
      cy.get('@options').click()
      cy.contains('Add new voters by email address').should('not.exist')
    }
  })
})
