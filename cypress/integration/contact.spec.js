describe('Formulario de contacto', () => {
  it('muestra el formulario', () => {
    cy.visit('/contact');
    cy.get('#contact-form').should('exist');
  });
});
