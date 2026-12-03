import { WhatsappIcon } from '@hugeicons/core-free-icons'
import { Link } from '@tanstack/react-router'
import { site } from '~/lib/site'
import { whatsappLink } from '~/lib/whatsapp'
import { Icon } from './icon'

export function CommissionCta({ whatsapp }: { whatsapp: string | null }) {
  return (
    <section className="cta" aria-labelledby="cta-title">
      <div className="stage" aria-hidden="true">
        <div className="frame frame-empty" data-frame="black" />
      </div>
      <div className="cta-text">
        <h2 id="cta-title">This frame is waiting for your picture</h2>
        <p>
          A face, a house, a view you miss. Tell {site.artist} what you want drawn, then agree on the
          size, medium and price before any work begins.
        </p>
        <div className="actions">
          <Link to="/commission" className="button">
            Commission a picture
          </Link>
          <a
            className="button button-quiet"
            href={whatsappLink(whatsapp, 'Hello, I would like to commission a picture.')}
            target="_blank"
            rel="noreferrer"
          >
            <Icon icon={WhatsappIcon} />
            Ask on WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}
