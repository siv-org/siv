import { useRouter } from 'next/router'
import { sharedDemoMethod } from 'src/demo/interactiveDemo/content'

export const Footer = () => {
  const { demo, election_id } = useRouter().query
  if (demo === '1' && typeof election_id === 'string' && sharedDemoMethod(election_id)) return null

  return (
    <p className="m-0 pt-6 text-center font-sans text-xs tracking-normal text-slate-500">
      Vote powered by{' '}
      <a
        className="font-semibold text-blue-600 hover:underline"
        href="https://siv.org"
        rel="noreferrer"
        target="_blank"
      >
        SIV.org
      </a>
    </p>
  )
}
