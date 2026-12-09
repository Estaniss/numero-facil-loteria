import { fireEvent, render, screen } from '@testing-library/react-native';

import { Ball } from '../Ball';
import { Button } from '../Button';
import { SegmentedControl } from '../SegmentedControl';

describe('Ball', () => {
  it('mostra a dezena com dois dígitos, inclusive 00', () => {
    render(
      <>
        <Ball number={7} />
        <Ball number={0} />
      </>,
    );
    expect(screen.getByText('07')).toBeTruthy();
    expect(screen.getByText('00')).toBeTruthy();
    expect(screen.getByLabelText('Dezena 07')).toBeTruthy();
  });

  it('aceita texto livre', () => {
    render(<Ball label="15" tone="accent" accentColor="#B05CD6" />);
    expect(screen.getByText('15')).toBeTruthy();
  });
});

describe('Button', () => {
  it('chama onPress', () => {
    const onPress = jest.fn();
    render(<Button label="Gerar jogos" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Gerar jogos' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('não chama onPress quando desabilitado ou carregando', () => {
    const onPress = jest.fn();
    render(
      <>
        <Button label="Desabilitado" onPress={onPress} disabled />
        <Button label="Carregando" onPress={onPress} loading />
      </>,
    );
    fireEvent.press(screen.getByLabelText('Desabilitado'));
    fireEvent.press(screen.getByLabelText('Carregando'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl', () => {
  it('troca de opção e ignora toque na já selecionada', () => {
    const onChange = jest.fn();
    render(
      <SegmentedControl
        options={[
          { value: 'a', label: 'Opção A' },
          { value: 'b', label: 'Opção B' },
        ]}
        value="a"
        onChange={onChange}
      />,
    );
    fireEvent.press(screen.getByLabelText('Opção A'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText('Opção B'));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});
