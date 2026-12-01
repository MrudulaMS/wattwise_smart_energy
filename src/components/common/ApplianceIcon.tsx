import {
  AirVent,
  Cpu,
  Fan,
  Flame,
  Lightbulb,
  Refrigerator,
  Tv,
  WashingMachine,
  type LucideProps,
} from 'lucide-react';
import type { ApplianceType } from '../../types/energy';

interface ApplianceIconProps extends LucideProps {
  category: ApplianceType;
}

export function ApplianceIcon({ category, ...props }: ApplianceIconProps) {
  switch (category) {
    case 'AC':
      return <AirVent {...props} />;
    case 'Refrigerator':
      return <Refrigerator {...props} />;
    case 'Television':
      return <Tv {...props} />;
    case 'Washing Machine':
      return <WashingMachine {...props} />;
    case 'Ceiling Fan':
      return <Fan {...props} />;
    case 'Lights':
      return <Lightbulb {...props} />;
    case 'Water Heater':
      return <Flame {...props} />;
    default:
      return <Cpu {...props} />;
  }
}
