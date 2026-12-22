import CubeColumnPage, { cubeColumnMetadata } from '@/components/puzzleCube/CubeColumnPage';

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = (props: Props) => cubeColumnMetadata('kinds', props);

export default function CubeKindsPage(props: Props) {
  return <CubeColumnPage slug="kinds" {...props} />;
}
