import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './logo';

describe('Logo', () => {
  it('mostra o nome SkillProof e esconde o símbolo dos leitores de tela', () => {
    const { container } = render(<Logo />);

    expect(screen.getByText('SkillProof')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
