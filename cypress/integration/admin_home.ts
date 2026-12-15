/* global cy, describe, expect, it */
describe('Community admin home', () => {
  it('selects and clears all ballots in the archive draft', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Ariana', valid: true })
    cy.intercept('GET', '/api/admin-elections-count', { archived_count: 1, election_count: 1 })
    const created_at = { _seconds: 1700000000 }
    cy.intercept('GET', '/api/admin-all-elections', {
      elections: [
        { created_at, election_title: 'Board', id: '1' },
        { archived_at: created_at, created_at, election_title: 'Budget', id: '2' },
      ],
    })
    cy.visit('/admin')
    cy.contains('button', 'Your ballots').click()
    cy.contains('button', '1 election archived').click()
    cy.contains('label', 'Select all').find('input').as('all').should('have.prop', 'indeterminate', true)
    cy.get('@all').click()
    cy.get('input[aria-label^="Keep"]:checked').should('have.length', 2)
    cy.get('@all').click()
    cy.get('input[aria-label^="Keep"]:checked').should('not.exist')
    cy.get('input[aria-label="Keep Board active"]').check()
    cy.get('@all').should('have.prop', 'indeterminate', true)
    cy.contains('button', 'Save: 1 active, 1 archived').should('exist')
  })

  it('hides the ballot list for a new account but keeps archived ballots accessible', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Ariana', valid: true })
    cy.intercept('GET', '/api/admin-elections-count', { archived_count: 0, election_count: 0 }).as('empty')
    cy.visit('/admin')
    cy.wait('@empty')
    cy.contains('a[href="/admin/conventions"]', 'Your Conventions').should('exist')
    cy.contains('Upgrade to Pro').should('not.exist')
    cy.contains('Verify your email').should('not.exist')
    cy.get('#election-title').should('be.visible')
    cy.contains('button', 'Your ballots').should('not.exist')
    cy.intercept('GET', '/api/admin-elections-count', { archived_count: 1, election_count: 0 })
    cy.reload()
    cy.contains('button', 'Your ballots').should('contain', '1 archived').and('be.enabled')
  })

  it('keeps ballots collapsed, shows locked Conventions, and preserves titles on failure', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', {
      email: 'test@example.com',
      name: 'Ariana',
      plan: 'free',
      valid: true,
    })
    cy.intercept('GET', '/api/admin-elections-count', { election_count: 1 })
    cy.intercept('GET', '/api/admin-all-elections', {
      elections: [{ created_at: { _seconds: 1700000000 }, election_title: 'Existing ballot', id: '123' }],
    })
    cy.intercept('POST', '/api/create-election', { body: { error: 'Test failure' }, statusCode: 500 }).as('create')
    cy.visit('/admin')
    cy.contains('Verify your email').should('be.visible')
    cy.get('header a[href="/admin"] img[alt="SIV"]').should('be.visible')
    cy.contains('Existing ballot').should('not.exist')
    cy.contains('button', 'Your ballots').should('have.attr', 'aria-expanded', 'false').click()
    cy.contains('Existing ballot').scrollIntoView().should('be.visible')
    cy.contains('button', 'Your ballots').should('have.attr', 'aria-expanded', 'true').click()
    cy.contains('h2', 'In-Person Conventions').contains('Pro feature').should('be.visible')
    cy.get('a[href="/admin/conventions"]').should('not.exist')
    cy.contains('section a', 'Upgrade').should('have.attr', 'href', '/admin/upgrade?from=In-Person%20Conventions')
    cy.get('#election-title-save').should('be.disabled')
    cy.get('#election-title').type('  Community election  ')
    cy.get('#election-title-save').should('have.css', 'background-color', 'rgb(26, 107, 74)')
    cy.viewport(375, 812)
    cy.window().then((win) => cy.stub(win, 'confirm').returns(false).as('confirmLogout'))
    cy.contains('header button', 'Ariana').click()
    cy.get('@confirmLogout').should('have.been.calledOnce')
    cy.contains('nav a', 'Get help').should('have.attr', 'href', 'mailto:help@siv.org')
    cy.contains('nav a', 'Protocol overview').should('have.attr', 'href', '/protocol')
    cy.get('#election-title-save').should('be.visible')
    cy.document().then((doc) => expect(doc.documentElement.scrollWidth).to.be.at.most(375))
    cy.screenshot('community-admin-mobile', { capture: 'fullPage' })
    cy.contains('nav a', 'Upgrade to Pro').should('have.attr', 'href', '/admin/upgrade')
    cy.contains('section a', 'Upgrade').scrollIntoView().should('be.visible')
    cy.contains('section', 'In-Person Conventions').screenshot('conventions-mobile')
    for (const width of [375, 532]) {
      cy.viewport(width, 812)
      cy.get('nav[aria-label="Support"] a').should((links) => {
        expect(new Set(links.toArray().map((link) => link.offsetTop)).size).to.equal(1)
      })
    }
    cy.get('#main-content').scrollTo('top', { ensureScrollable: false })
    cy.viewport(1440, 1100)
    cy.screenshot('community-admin-desktop', { capture: 'fullPage' })
    cy.get('#election-title').type('{enter}')
    cy.wait('@create').its('request.body').should('deep.equal', { election_title: 'Community election' })
    cy.get('[role="alert"]').should('contain', 'Please try again')
    cy.get('#election-title').should('have.value', '  Community election  ')
    cy.get('#election-title-save').should('not.be.disabled')
  })
})
