import { Redirect } from 'expo-router'

// Sur le web, une adresse inconnue (ou une page hébergée dans un sous-dossier) ramène à l'accueil.
export default function NotFound() {
  return <Redirect href="/" />
}
