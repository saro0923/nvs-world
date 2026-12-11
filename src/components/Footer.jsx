import { shop } from '../data/shop'
import { whatsappUrl } from '../utils/whatsapp'
import { SocialIcon, WhatsAppIcon } from './Icons'

export function Footer() {
  const chat = whatsappUrl(shop.whatsappNumber, 'Hi! I have a question about your pet products.')
  const phoneHref = shop.phone ? `tel:${shop.phone.replace(/[^\d+]/g, '')}` : null

  return (
    <footer className="footer" id="contact">
      <div className="footer__inner">
        <div className="footer__about">
          {shop.logo ? <img src={shop.logo} alt={`${shop.name} logo`} className="footer__logo" width="104" height="104" loading="lazy" /> : null}
          <div>
            <p className="footer__name">{shop.name}</p>
            <p className="footer__note">Pet food, toys and accessories. Orders are placed on WhatsApp; stock, delivery and payment are confirmed in the chat.</p>
            {chat ? (
              <a className="footer__whatsapp" href={chat} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> Chat on WhatsApp
              </a>
            ) : null}
          </div>
        </div>

        {shop.address || shop.phone || shop.openingHours || shop.email ? (
          <div className="footer__visit">
            <h2 className="footer__heading">Visit the shop</h2>
            <dl className="footer__details">
              {shop.address ? (
                <div>
                  <dt>Address</dt>
                  <dd>
                    <address>{shop.address}</address>
                    {shop.mapsUrl ? (
                      <a className="footer__directions" href={shop.mapsUrl} target="_blank" rel="noopener noreferrer">
                        Get directions
                        <span className="visually-hidden"> (opens Google Maps in a new tab)</span>
                      </a>
                    ) : null}
                  </dd>
                </div>
              ) : null}
              {shop.phone ? (
                <div>
                  <dt>Phone</dt>
                  <dd>
                    <a href={phoneHref}>{shop.phone}</a>
                  </dd>
                </div>
              ) : null}
              {shop.openingHours ? (
                <div>
                  <dt>Hours</dt>
                  <dd>{shop.openingHours}</dd>
                </div>
              ) : null}
              {shop.email ? (
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${shop.email}`}>{shop.email}</a>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}

        <div className="footer__side">
          {shop.socialLinks.length ? (
            <>
              <h2 className="footer__heading">Follow us</h2>
              <ul className="socials socials--footer" aria-label="Social media">
                {shop.socialLinks.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
                      <SocialIcon label={s.label} url={s.url} />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>
      <p className="footer__legal">
        © {new Date().getFullYear()} {shop.name}{shop.city ? `, ${shop.city}` : ''}
      </p>
    </footer>
  )
}
