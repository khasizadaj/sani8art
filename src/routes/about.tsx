import { createFileRoute } from '@tanstack/react-router'
import { CommissionCta } from '~/components/commission-cta'
import { site } from '~/lib/site'
import { Route as RootRoute } from './__root'

export const Route = createFileRoute('/about')({
  ssr: true,
  head: () => ({
    meta: [
      { title: `About | ${site.name}` },
      { name: 'description', content: `About ${site.artist} and how buying a picture works.` },
    ],
  }),
  component: About,
})

function About() {
  const { whatsapp } = RootRoute.useLoaderData()
  return (
    <>
      <div className="prose">
        <h1>{site.artist} draws and paints</h1>
        <p>
          Ink, charcoal, watercolour, gouache and oil. The subjects are ordinary ones: fruit on a
          table, boats, rooftops, a lit window across the street.
        </p>
        <h2>Buying a picture</h2>
        <p>
          Every picture here is an original, shown in the frame it is sold in. Press Buy and WhatsApp
          opens with the title already written. {site.artist} will confirm that it is still available
          and arrange payment and delivery with you.
        </p>
        <h2>Having one made</h2>
        <p>
          If nothing here is quite right, ask for a commission. Say what you want drawn and roughly
          how large. Photographs help, and you can send them in the same chat.
        </p>
      </div>
      <CommissionCta whatsapp={whatsapp} />
    </>
  )
}
