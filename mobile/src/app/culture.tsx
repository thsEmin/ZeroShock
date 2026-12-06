import { Redirect } from 'expo-router';

/** Old links to the Culture tab open the Culture pane of the Explore tab. */
export default function CultureRedirect() {
  return <Redirect href="/explore?view=culture" />;
}
