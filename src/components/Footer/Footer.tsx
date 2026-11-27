import { useId } from 'react'
import { SocialLinks } from '../SocialLinks'
import './Footer.css'

const benefits = [
  {
    letter: 'W',
    title: 'Segurança da carteira',
    description: 'Proteja sua carteira e colecione arte digital verificada com confiança.',
  },
  {
    letter: 'C',
    title: 'Criadores em destaque',
    description: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  },
  {
    letter: 'D',
    title: 'Alertas de lançamentos',
    description: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  },
]

const collections = ['Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Utilidade']

type FooterProps = {
  className?: string
  catalogHref?: string
}

export function Footer({ className, catalogHref = '/#mercado' }: FooterProps) {
  const newsletterId = useId()
  const footerClass = className ? `footer wrap ${className}` : 'footer wrap'
  return (
    <footer className={footerClass}>
      <div className="footer-benefits">
        {benefits.map(({ letter, title, description }) => (
          <div className="benefit" key={letter}>
            <span aria-hidden="true">{letter}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
        <form className="newsletter" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor={newsletterId}>Antecipe-se ao próximo lançamento</label>
          <div>
            <input id={newsletterId} type="email" placeholder="digite seu e-mail..." />
            <button type="submit">Enviar</button>
          </div>
          <p>Receba lançamentos selecionados, histórias de criadores e novidades do mercado.</p>
        </form>
      </div>
      <div className="footer-brandline">
        <strong>KURIO</strong>
        <span>Feito para colecionadores,<br />criadores e cultura</span>
        <a href="mailto:contato@email.com">contato@email.com</a>
        <a href="tel:+551140028922">+55 11 4002 8922</a>
      </div>
      <div className="footer-links">
        <div>
          <h3>Meu perfil</h3>
          <a href="/profile">Meu perfil</a>
          <a href="#perfil">Minha coleção</a>
          <a href="#perfil">Atividade</a>
          <a href="#perfil">Estúdio do criador</a>
          <a href="#perfil">Lista de interesse</a>
        </div>
        <div>
          <h3>Central de ajuda</h3>
          <a href="#ajuda">Central de ajuda</a>
          <a href="#ajuda">Como comprar NFTs</a>
          <a href="#ajuda">Carteira e segurança</a>
          <a href="#ajuda">Política do mercado</a>
          <a href="#ajuda">Denunciar item</a>
        </div>
        <div>
          <h3>Coleções</h3>
          {collections.map((name) => <a key={name} href={catalogHref}>{name}</a>)}
        </div>
        <div>
          <h3>Redes sociais</h3>
          <SocialLinks />
          <h3 className="wallet-title">Carteiras compatíveis</h3>
          <p className="wallet-list">METAMASK · WALLETCONNECT · COINBASE</p>
        </div>
      </div>
      <p className="copyright">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  )
}
