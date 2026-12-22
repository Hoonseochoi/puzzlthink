import CubeColumnPage, { cubeColumnMetadata } from '@/components/puzzleCube/CubeColumnPage';

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = (props: Props) => cubeColumnMetadata('formulas', props);

export default function CubeFormulasPage(props: Props) {
  return <CubeColumnPage slug="formulas" {...props} />;
}
