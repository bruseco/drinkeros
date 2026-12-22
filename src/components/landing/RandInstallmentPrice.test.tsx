import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import RandInstallmentPrice from './RandInstallmentPrice';
it('emphasizes the installment while keeping cash, interest and total visible',()=>{
 render(<RandInstallmentPrice cashPrice={197} installment="21,59" gradient="linear-gradient(red,green)" pulsing={false}/>);
 expect(screen.getByText('R$ 21,59')).toHaveClass('text-5xl');
 expect(screen.getByText(/197,00 à vista/)).toBeVisible();
 expect(screen.getByText(/Simulação com juros/)).toHaveTextContent(/259,08/);
 expect(screen.getByText(/Condições finais no checkout/)).toBeVisible();
});
