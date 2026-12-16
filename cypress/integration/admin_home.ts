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
    cy.window().then((win) => cy.stub(win, 'confirm').returns(false))
    cy.contains('header button', 'Ariana').click()
    cy.window().its('confirm').should('have.been.calledOnce')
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

describe('Election navigation', () => {
  it('keeps the election ID and rename action in the manager header', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Ariana', valid: true })
    cy.intercept('GET', '/api/election/123/admin/load-admin', {
      election_id: '123',
      election_title: 'Annual Board Election',
    })
    cy.intercept('POST', '/api/election/123/admin/rename-election', { statusCode: 200 }).as('rename')
    cy.viewport(1280, 900)
    cy.visit('/election/123/manager')
    cy.contains('#admin-headerbar', 'ID: 123').should('be.visible')
    cy.window().then((win) => cy.stub(win, 'prompt').returns('Annual Board'))
    cy.contains('#admin-headerbar button', 'Board').click()
    cy.wait('@rename').its('request.body').should('deep.equal', { new_title: 'Annual Board' })
  })

  it('keeps the election title and Free upgrade link available on desktop and mobile', () => {
    cy.intercept('GET', '/api/validate-admin-jwt', { email_verified_at: 1, name: 'Ariana', plan: 'free', valid: true })
    cy.intercept('GET', '/api/election/123/admin/load-admin', {
      ballot_design_finalized: true,
      election_id: '123',
      election_title: 'Annual Board Election',
      threshold_public_key: 'test',
      voter_applications_allowed: true,
    })
    cy.intercept('GET', '/api/election/123/admin/get-server-decryption-key-status', { server_has_private_key: true })
    cy.viewport(1280, 900)
    cy.visit('/admin/123/voters')
    cy.contains('header button', 'Annual Board Election').should('be.visible')
    cy.get('nav a[aria-current="page"]').should('contain', 'Voters')
    cy.get('nav a[href="/admin/upgrade"]').should('be.visible')
    cy.get('.sidebar [aria-label="Ballot Design complete"]').should('be.visible')
    cy.get('#main-content canvas').should('be.visible')
    cy.screenshot('election-desktop')
    const toggle = 'button[aria-controls="election-sidebar"]'
    cy.get('header a[href="/admin"]').parent().should('have.css', 'width', '240px')
    cy.get('header img[alt="SIV"]').then((logo) => {
      const top = logo[0].getBoundingClientRect().top
      cy.get(toggle).click()
      cy.get('#election-sidebar').should('have.css', 'width', '76px')
      cy.get('header a[href="/admin"]').parent().should('have.css', 'width', '76px')
      cy.get(toggle).should((button) => {
        expect(logo[0].getBoundingClientRect().top).to.equal(top)
        expect(button[0].getBoundingClientRect().top).to.be.greaterThan(logo[0].getBoundingClientRect().bottom)
      })
    })
    cy.reload()
    cy.get(toggle).should('have.attr', 'aria-expanded', 'false')
    cy.get('#election-sidebar a[href="/admin/upgrade"]').trigger('mouseover')
    cy.contains('[role="tooltip"]', 'Upgrade to Pro').should('be.visible')
    cy.get('#main-content canvas').should('be.visible')
    cy.screenshot('election-collapsed')
    cy.get(toggle).click()
    cy.get('#election-sidebar').should('have.css', 'width', '240px')
    cy.get(toggle).click()
    cy.viewport(375, 812)
    cy.contains('Step 3: Voters').click()
    cy.get('nav a[href="/admin/upgrade"]:visible').should('have.length', 1)
    cy.screenshot('election-mobile')
    cy.intercept('GET', '/api/validate-admin-jwt', { name: 'Ariana', plan: 'pro', valid: true })
    cy.intercept('GET', '/api/election/123/admin/load-admin', {
      election_id: '123',
      election_title: 'Annual Board Election for the Community Association and its Regional Representatives',
    })
    cy.visit('/admin/123/privacy')
    cy.contains('header button', 'Regional Representatives').should('be.visible')
    cy.get('#admin-headerbar').then((header) => {
      cy.get('#main-content').should((content) => {
        expect(content[0].getBoundingClientRect().top).to.equal(header[0].getBoundingClientRect().bottom)
      })
    })
    cy.contains('Step 2: Privacy').click()
    cy.get('nav a[href="/admin/upgrade"]').should('not.exist')
  })
})
