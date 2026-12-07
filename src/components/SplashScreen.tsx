import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import '../styles/SplashScreen.css';
import useCepChecker from '../hooks/useCepChecker';
import { buildWhatsAppLink, formatPhone } from '../lib/cep';
import { trackWhatsAppClick } from '../lib/track';
import { API_BASE_URL } from '../config/api';

interface SplashScreenProps {
  onEnter: () => void;
}

const DEFAULT_LOGO = 'https://mundonetbandalarga.com.br/wp-content/uploads/2023/10/logo-mundonet.png';

const DEFAULT_UI = {
  cepPlaceholder: 'Digite seu CEP',
  cepButtonText: 'Consultar disponibilidade',
  btnClientText: 'SOU CLIENTE',
  btnLeadText: 'QUERO SER CLIENTE',
  bgColor1: '#00123f',
  bgColor2: '#005CFF',
  ctaBg: '#FCB900',
  ctaColor: '#002D72',
  btn1Bg: '#FFFFFF',
  btn1Color: '#002D72',
  btn2Color: '#FFFFFF',
};

type UiSettings = typeof DEFAULT_UI;

export const SplashScreen = ({ onEnter }: SplashScreenProps) => {
  const { settings, ready, cep, setCep, result, addressInfo, handleVerify, handleByAddress, reset, interest } = useCepChecker();
  const [bgUrl, setBgUrl] = useState('');
  const [bgUrlMobile, setBgUrlMobile] = useState('');
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);
  const [ui, setUi] = useState<UiSettings>(DEFAULT_UI);
  const [focused, setFocused] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadWhats, setLeadWhats] = useState('');
  const [addrMode, setAddrMode] = useState(false);
  const [addr, setAddr] = useState({ rua: '', bairro: '', cidade: '' });
  const [addrBusy, setAddrBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const leadDigits = leadWhats.replace(/\D/g, '');
  const leadNameUp = leadName.trim().toUpperCase();
  const leadValid = leadName.trim().length >= 2 && leadDigits.length === 11;

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/settings?_t=${Date.now()}`)
      .then(res => res.json())
      .then(data => {
        if (!active) return;
        // Tela inicial desativada pelo admin → entra direto no site
        if (data.splash_enabled?.value === 'false') {
          onEnter();
          return;
        }
        const g = (key: string) => data[key]?.value || '';
        if (g('splash_bg_url')) setBgUrl(g('splash_bg_url'));
        if (g('splash_bg_url_mobile')) setBgUrlMobile(g('splash_bg_url_mobile'));
        if (g('splash_logo_url')) setLogoUrl(g('splash_logo_url'));
        else if (g('logo_url')) setLogoUrl(g('logo_url'));

        setUi({
          cepPlaceholder: g('splash_cep_placeholder') || DEFAULT_UI.cepPlaceholder,
          cepButtonText: g('splash_cep_button_text') || DEFAULT_UI.cepButtonText,
          btnClientText: g('splash_btn_client_text') || DEFAULT_UI.btnClientText,
          btnLeadText: g('splash_btn_lead_text') || DEFAULT_UI.btnLeadText,
          bgColor1: g('splash_bg_color1') || DEFAULT_UI.bgColor1,
          bgColor2: g('splash_bg_color2') || DEFAULT_UI.bgColor2,
          ctaBg: g('splash_cep_btn_bg') || DEFAULT_UI.ctaBg,
          ctaColor: g('splash_cep_btn_color') || DEFAULT_UI.ctaColor,
          btn1Bg: g('splash_btn1_bg') || DEFAULT_UI.btn1Bg,
          btn1Color: g('splash_btn1_color') || DEFAULT_UI.btn1Color,
          btn2Color: g('splash_btn2_color') || DEFAULT_UI.btn2Color,
        });
      })
      .catch(() => { /* mantém padrões */ });
    return () => { active = false; };
  }, [onEnter]);

  const showForm = result === 'idle' || result === 'invalid';

  const focusCep = () => {
    // ⚠️ O foco precisa acontecer DENTRO do gesto do usuário (click/touch).
    // setTimeout/await/rAF quebram esse contexto e o celular NÃO abre o teclado.
    const focusNow = () => {
      const el = inputRef.current;
      if (!el) return false;
      el.focus();
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return true;
    };

    if (focusNow()) return; // caso normal: formulário de CEP já está na tela

    // Formulário não está na tela (modo "não sei meu CEP" ou resultado):
    // flushSync renderiza AGORA, ainda dentro do gesto → o campo existe e é focado
    flushSync(() => {
      setAddrMode(false);
      reset();
    });
    focusNow();
  };

  const handleReset = () => {
    setLeadName('');
    setLeadWhats('');
    reset();
  };

  const handleAddressSubmit = async () => {
    if (addrBusy || !addr.rua.trim() || !addr.cidade.trim()) return;
    setAddrBusy(true);
    try {
      await handleByAddress(addr.rua, addr.bairro, addr.cidade);
    } finally {
      setAddrBusy(false);
    }
  };

  const BLUE = '#005CFF'; // azul destaque dos botões

  // Duas imagens como variáveis CSS: o media query (CSS) troca sozinho
  // entre desktop e celular, sem JS, sem piscar na rotação da tela.
  // Se a mobile estiver vazia, o CSS cai automaticamente na principal.
  const bgStyle = {
    '--bg-desk': bgUrl
      ? `url("${bgUrl}")`
      : `linear-gradient(135deg, ${ui.bgColor1} 0%, ${ui.bgColor2} 100%)`,
    ...(bgUrlMobile ? { '--bg-mob': `url("${bgUrlMobile}")` } : {}),
  } as CSSProperties;

  return (
    <div
      className={`splash ${focused ? 'splash--focused' : ''} ${showForm ? 'splash--form' : 'splash--result'}`}
      style={{ '--splash-accent': ui.ctaBg } as CSSProperties}
    >
      <div className="splash__bg" style={bgStyle} />

      <div className="splash__content">
        <img className="splash__logo" src={logoUrl} alt="Mundonet Telecom" />

        {ready && settings.enabled && (
          <div className="splash__cep">
            {showForm && !addrMode && (
              <>
                <div className={`splash__field ${result === 'invalid' ? 'has-error' : ''}`}>
                  <input
                    ref={inputRef}
                    className="splash__input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="postal-code"
                    maxLength={9}
                    placeholder={ui.cepPlaceholder}
                    value={cep}
                    onChange={e => setCep(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleVerify();
                      }
                    }}
                  />
                </div>
                {result === 'invalid' && (
                  <div className="splash__msg splash__msg--error" role="alert">
                    {settings.invalid_msg}
                  </div>
                )}
                <button
                  type="button"
                  className="splash__consult"
                  style={{ backgroundColor: ui.ctaBg, color: ui.ctaColor }}
                  onClick={handleVerify}
                >
                  {result === 'invalid' ? 'Tentar novamente' : ui.cepButtonText}
                </button>
                <button
                  type="button"
                  className="splash__link splash__nocep"
                  onClick={() => setAddrMode(true)}
                >
                  Não sei meu CEP
                </button>
              </>
            )}

            {showForm && addrMode && (
              <>
                <div className="splash__lead">
                  <input
                    className="splash__lead-input"
                    type="text"
                    placeholder="Nome da rua"
                    autoComplete="street-address"
                    maxLength={80}
                    value={addr.rua}
                    onChange={e => setAddr(a => ({ ...a, rua: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddressSubmit(); } }}
                  />
                  <input
                    className="splash__lead-input"
                    type="text"
                    placeholder="Bairro"
                    maxLength={60}
                    value={addr.bairro}
                    onChange={e => setAddr(a => ({ ...a, bairro: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddressSubmit(); } }}
                  />
                  <input
                    className="splash__lead-input"
                    type="text"
                    placeholder="Cidade"
                    autoComplete="address-level2"
                    maxLength={60}
                    value={addr.cidade}
                    onChange={e => setAddr(a => ({ ...a, cidade: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddressSubmit(); } }}
                  />
                </div>
                <button
                  type="button"
                  className="splash__consult"
                  style={{
                    backgroundColor: ui.ctaBg,
                    color: ui.ctaColor,
                    opacity: addrBusy || !addr.rua.trim() || !addr.cidade.trim() ? 0.5 : 1,
                  }}
                  disabled={addrBusy || !addr.rua.trim() || !addr.cidade.trim()}
                  onClick={handleAddressSubmit}
                >
                  {addrBusy ? 'Consultando...' : ui.cepButtonText}
                </button>
                <button
                  type="button"
                  className="splash__link splash__nocep"
                  onClick={() => setAddrMode(false)}
                >
                  Já sei meu CEP
                </button>
              </>
            )}

            {result === 'success' && (
              <div className="splash__result splash__result--success">
                <p className="splash__result-title">{settings.success_msg}</p>
                {addressInfo && (
                  <p className="splash__address">
                    {addressInfo.street && <>{addressInfo.street}<br /></>}
                    {addressInfo.neighborhood && <>{addressInfo.neighborhood}<br /></>}
                    {addressInfo.city && addressInfo.uf && <>{addressInfo.city} - {addressInfo.uf}</>}
                  </p>
                )}
                <div className="splash__lead">
                  <input
                    className="splash__lead-input splash__caps"
                    type="text"
                    placeholder="SEU NOME"
                    autoComplete="name"
                    maxLength={60}
                    value={leadName}
                    onChange={e => setLeadName(e.target.value)}
                  />
                  <input
                    className="splash__lead-input"
                    type="tel"
                    placeholder="(00) 00000-0000"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={16}
                    value={leadWhats}
                    onChange={e => setLeadWhats(formatPhone(e.target.value))}
                  />
                  {!leadValid && (
                    <p className="splash__lead-hint">
                      Preencha seu nome e o WhatsApp completo — 11 dígitos (XX) XXXXX-XXXX
                    </p>
                  )}
                </div>
                <div className="splash__result-actions">
                  <button
                    type="button"
                    className="splash__mini splash__mini--solid"
                    style={{ backgroundColor: ui.btn1Bg, color: ui.btn1Color }}
                    onClick={onEnter}
                  >
                    Acessar o site
                  </button>
                  <a
                    className={`splash__mini splash__mini--ghost ${leadValid ? '' : 'is-disabled'}`}
                    style={{ backgroundColor: BLUE, color: '#fff', borderColor: BLUE }}
                    href={buildWhatsAppLink(settings.whatsapp_link, cep, addressInfo, {
                      name: leadNameUp,
                      whatsapp: leadDigits,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!leadValid}
                    onClick={e => {
                      if (!leadValid) {
                        e.preventDefault();
                        return;
                      }
                      trackWhatsAppClick(cep, 'splash', {
                        name: leadNameUp,
                        whatsapp: leadDigits,
                      });
                    }}
                  >
                    Falar com especialista
                  </a>
                </div>
                <button type="button" className="splash__link" onClick={handleReset}>
                  Fazer nova consulta
                </button>
              </div>
            )}

            {(result === 'fail' || result === 'pending') && (
              <div className="splash__result splash__result--fail">
                <p className="splash__result-title">
                  {result === 'pending'
                    ? 'Não conseguimos identificar seu CEP pelo endereço 😕'
                    : settings.fail_msg}
                </p>
                {!interest.sent ? (
                  <div className="splash__interest">
                    <p className="splash__interest-title">
                      {result === 'pending'
                        ? 'Deixe seus dados que nossa equipe verifica se atendemos sua região:'
                        : 'Deixe seus dados para quando expandirmos sua região:'}
                    </p>
                    <input
                      className="splash__interest-input splash__caps"
                      type="text"
                      placeholder="SEU NOME"
                      autoComplete="name"
                      maxLength={60}
                      value={interest.nome}
                      onChange={e => interest.setNome(e.target.value)}
                    />
                    <input
                      className="splash__interest-input"
                      type="text"
                      placeholder="Endereço (rua, nº)"
                      value={interest.endereco}
                      onChange={e => interest.setEndereco(e.target.value)}
                    />
                    <input
                      className="splash__interest-input"
                      type="text"
                      placeholder="Bairro"
                      value={interest.bairro}
                      onChange={e => interest.setBairro(e.target.value)}
                    />
                    <input
                      className="splash__interest-input"
                      type="tel"
                      placeholder="(00) 00000-0000"
                      value={interest.whatsapp}
                      onChange={e => interest.setWhatsapp(e.target.value)}
                      maxLength={16}
                      inputMode="numeric"
                    />
                    {!interest.valid && (
                      <p className="splash__lead-hint">
                        Preencha seu nome e o WhatsApp completo — 11 dígitos (XX) XXXXX-XXXX
                      </p>
                    )}
                    <button
                      type="button"
                      className="splash__consult"
                      onClick={interest.submit}
                      disabled={interest.sending || !interest.valid}
                      style={{
                        backgroundColor: ui.ctaBg,
                        color: ui.ctaColor,
                        opacity: interest.sending || !interest.valid ? 0.5 : 1,
                      }}
                    >
                      {interest.sending ? 'Enviando...' : 'Enviar dados de interesse'}
                    </button>
                  </div>
                ) : (
                  <div className="splash__sent">
                    Dados enviados com sucesso! Quando expandirmos sua região, entraremos em contato.
                  </div>
                )}
                <button type="button" className="splash__link" onClick={reset}>
                  Tentar outro CEP
                </button>
              </div>
            )}
          </div>
        )}

        <div className="splash__actions">
          <button
            type="button"
            className="splash__cta splash__cta--primary"
            style={{ backgroundColor: ui.btn1Bg, color: ui.btn1Color, borderColor: ui.btn1Bg }}
            onClick={onEnter}
          >
            {ui.btnClientText}
          </button>
          <button
            type="button"
            className="splash__cta splash__cta--outline"
            style={{ backgroundColor: BLUE, color: '#fff', borderColor: BLUE }}
            onClick={focusCep}
          >
            {ui.btnLeadText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
