/* global cy, expect, it */
// Run: bun run e2e --spec cypress/integration/link_auth_transition.ts
for (const outcome of ['success', 'cancelled', 'rejected']) {
  it(`keeps the saved ballot visible during auth navigation (${outcome})`, () => {
    let finishNavigation: () => void
    let flashedReceipt = false
    cy.intercept('GET', '/api/election/link-transition-test/info', {
      ballot_design: [
        {
          budget_available: 100,
          id: 'vote',
          options: [{ name: 'Proposal A' }],
          title: 'Test ballot',
          type: 'budget',
          write_in_allowed: false,
        },
      ],
      ballot_design_finalized: true,
      threshold_public_key: 'e2f2ae0a6abc4e71a884a961c500515f58e30b6aa582dd8db6a65945e08d2d76',
    })
    cy.intercept('POST', '/api/submit-vote', {
      link_auth: 'abcdef1234',
      visit_to_add_auth: '/election/link-transition-test/auth?link=abcdef1234',
    }).as('submit')
    cy.visit('/election/link-transition-test/vote?auth=link', {
      onBeforeLoad: (win) => win.localStorage.clear(),
    })
    cy.get('[aria-label="Amount for Proposal A"]').type('10')
    cy.window().then((win) => {
      const router = (win as unknown as { next: { router: { push: (url: string) => Promise<boolean> } } }).next.router
      const push = router.push.bind(router)
      const navigation = new Promise<void>((resolve) => (finishNavigation = resolve))
      cy.stub(router, 'push').callsFake(async (...args: Parameters<typeof router.push>) => {
        await navigation
        if (outcome === 'rejected') throw new Error('Navigation failed')
        return outcome === 'cancelled' ? false : push(...args)
      })
      new win.MutationObserver(() => {
        if (win.document.querySelector('h1')?.textContent === 'Vote Submitted.') flashedReceipt = true
      }).observe(win.document.body, { childList: true, subtree: true })
    })
    cy.contains('a', /^Submit$/).click()
    cy.wait('@submit')
    cy.contains('a', 'Submitting...').should('have.attr', 'aria-disabled', 'true')
    cy.contains('h1', 'Cast Your Vote').should('be.visible')
    cy.get('[aria-label="Amount for Proposal A"]')
      .should('have.value', '10')
      .then(($input) => {
        const input = $input[0] as HTMLInputElement
        expect(input.closest('[inert]')).not.to.eq(null)
      })
    cy.window().should((win) => {
      const saved = JSON.parse(win.localStorage.getItem('voter-link-transition-test-link') || '{}')
      expect(saved.submitted_at).to.be.a('string')
      expect(saved.link_auth).to.eq('abcdef1234')
    })
    cy.then(() => finishNavigation())
    if (outcome === 'success') {
      cy.contains('h1', 'One last step for your vote to count').should('be.visible')
    } else {
      cy.contains('a', 'Continue to the authentication step').should(
        'have.attr',
        'href',
        '/election/link-transition-test/auth?link=abcdef1234',
      )
      cy.contains('a', 'Continue to the authentication step').then(($link) => {
        const link = $link[0] as HTMLAnchorElement
        expect(link.closest('[inert]')).to.eq(null)
        link.focus()
        expect(link.ownerDocument.activeElement).to.eq(link)
      })
      cy.contains('a', /^Submit$/).should('not.exist')
    }
    cy.get('@submit.all').should('have.length', 1)
    cy.then(() => expect(flashedReceipt).to.eq(false))
  })
}
