import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { Stepper } from '../Stepper';

function Harness({
  initial = 5,
  min = 1,
  max = 9,
}: {
  initial?: number;
  min?: number;
  max?: number;
}) {
  const [value, setValue] = useState(initial);
  return <Stepper label="Jogos" value={value} min={min} max={max} onChange={setValue} />;
}

describe('Stepper', () => {
  it('aumenta e diminui com toques simples', () => {
    render(<Harness />);
    fireEvent.press(screen.getByLabelText('Aumentar jogos'));
    expect(screen.getByLabelText('Jogos: 6')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Diminuir jogos'));
    fireEvent.press(screen.getByLabelText('Diminuir jogos'));
    expect(screen.getByLabelText('Jogos: 4')).toBeTruthy();
  });

  it('desabilita os botões nos limites', () => {
    render(<Harness initial={9} />);
    expect(screen.getByLabelText('Aumentar jogos')).toBeDisabled();
    expect(screen.getByLabelText('Diminuir jogos')).toBeEnabled();
  });

  it('repete enquanto o botão é mantido e para ao soltar, sem passar do limite', () => {
    jest.useFakeTimers();
    render(<Harness initial={1} max={6} />);
    const plus = screen.getByLabelText('Aumentar jogos');
    fireEvent(plus, 'longPress');
    act(() => {
      jest.advanceTimersByTime(190);
    });
    expect(screen.getByLabelText('Jogos: 4')).toBeTruthy(); // 1 + passo imediato + 2 repetições
    fireEvent(plus, 'pressOut');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByLabelText('Jogos: 4')).toBeTruthy();

    fireEvent(screen.getByLabelText('Aumentar jogos'), 'longPress');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByLabelText('Jogos: 6')).toBeTruthy();
    jest.useRealTimers();
  });
});
