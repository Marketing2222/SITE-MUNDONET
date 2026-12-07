import { useEffect, useState } from 'react';
import { apiFetch } from '../hooks/useAuth';
import { ImageUpload } from '../components/ImageUpload';
import { ColorPicker } from '../components/ColorPicker';
import { ToggleSwitch } from '../components/ToggleSwitch';

interface Setting { key: string; value: string; label: string; }

const GENERAL_KEYS = [
  'site_name', 'admin_panel_name', 'logo_url', 'favicon_url', 'primary_color',
  'whatsapp_float', 'footer_cnpj', 'footer_anatel',
  'loading_mascot_url',
  'splash_enabled', 'splash_bg_url', 'splash_bg_url_mobile', 'splash_logo_url',
  'splash_cep_placeholder', 'splash_cep_button_text',
  'splash_btn_client_text', 'splash_btn_lead_text',
  'splash_bg_color1', 'splash_bg_color2',
  'splash_cep_btn_bg', 'splash_cep_btn_color',
  'splash_btn1_bg', 'splash_btn1_color', 'splash_btn2_color',
];

export const ManageSettings = () => {
  const [form, setForm] = useState<Record<string, string>>({});
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);

  const load = async () => {
    const data: Setting[] = await apiFetch('/settings/all');
    const obj: Record<string, string> = {};
    const lbl: Record<string, string> = {};
    data.forEach(f => { obj[f.key] = f.value; lbl[f.key] = f.label; });
    setForm(obj);
    setLabels(lbl);
    setWhatsappEnabled(!!obj.whatsapp_float);
  };

  useEffect(() => { load(); }, []);

  const set = (key: string, val: string) => setForm(prev => ({ ...prev, [key]: val }));

  const save = async () => {
    setSaving(true);
    setMsg('');
    try {
      const toSave = GENERAL_KEYS.filter(k => k in form);
      const settings = toSave.map(k => ({
        key: k, value: form[k] || '', label: labels[k] || k
      }));
      await apiFetch('/settings/batch', {
        method: 'PUT',
        body: JSON.stringify({ settings })
      });
      setMsg('Configuracoes salvas com sucesso!');
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const splashSub = (t: string) => (
    <div style={{
      marginTop: 8, paddingTop: 12, borderTop: '1px solid var(--adm-border)',
      fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.6px',
      color: 'var(--adm-accent)', textTransform: 'uppercase',
    }}>
      {t}
    </div>
  );

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Configuracoes Gerais</h2>
          <p>Identidade visual, contato e informacoes do site.</p>
        </div>
        <button className="admin-btn primary" onClick={save} disabled={saving}>
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

      {msg && (
        <div className={`admin-alert ${msg.includes('sucesso') ? 'success' : 'error'}`}>
          {msg}
        </div>
      )}

      <div className="admin-settings-grid">

        {/* Identidade Visual */}
        <div className="admin-settings-card">
          <h3>Identidade Visual</h3>
          <div className="admin-form">
            <div className="admin-field">
              <label>Nome do Site</label>
              <input
                value={form.site_name || ''}
                onChange={e => set('site_name', e.target.value)}
                placeholder="MundoNet"
              />
            </div>
            <div className="admin-field">
              <label>Nome do Painel Admin</label>
              <input
                value={form.admin_panel_name || ''}
                onChange={e => set('admin_panel_name', e.target.value)}
                placeholder="Admin"
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Nome exibido no topo da barra lateral do painel administrativo.
              </p>
            </div>
            <div className="admin-field">
              <label>Logo</label>
              <ImageUpload value={form.logo_url || ''} onChange={v => set('logo_url', v)} />
            </div>
            <div className="admin-field">
              <label>Favicon</label>
              <ImageUpload value={form.favicon_url || ''} onChange={v => set('favicon_url', v)} />
            </div>
            <div className="admin-field">
              <label>Mascote da Tela de Carregamento</label>
              <ImageUpload value={form.loading_mascot_url || ''} onChange={v => set('loading_mascot_url', v)} />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Imagem exibida no centro da tela de carregamento ao acessar o site. Se vazio, sera exibido um spinner com a letra "M".
              </p>
            </div>
            <div className="admin-field">
              <label>Cor Principal</label>
              <ColorPicker value={form.primary_color || '#002D72'} onChange={v => set('primary_color', v)} />
            </div>
          </div>
        </div>

        {/* Tela Inicial (Splash) */}
        <div className="admin-settings-card">
          <h3>Tela Inicial (Splash)</h3>
          <div className="admin-form">
            <div className="admin-field">
              <label>Tela Inicial Ativada</label>
              <ToggleSwitch
                value={form.splash_enabled !== 'false'}
                onChange={v => set('splash_enabled', v ? 'true' : 'false')}
                label={form.splash_enabled !== 'false' ? 'Ativada' : 'Desativada'}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Quando ativada, o visitante vê a tela inicial (logo + consulta de CEP) antes de entrar no site.
              </p>
            </div>
            <div className="admin-field">
              <label>Imagem de Fundo (Papel de Parede)</label>
              <ImageUpload value={form.splash_bg_url || ''} onChange={v => set('splash_bg_url', v)} />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Imagem que cobre toda a tela inicial. Se vazio, é exibido um degradê azul padrão.
              </p>
            </div>
            <div className="admin-field">
              <label>Imagem de Fundo — Celular</label>
              <ImageUpload value={form.splash_bg_url_mobile || ''} onChange={v => set('splash_bg_url_mobile', v)} />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Usada apenas em telas de celular (até 720px). Se vazia, é usada a imagem principal.
                Recomendado: vertical (retrato).
              </p>
            </div>
            <div className="admin-field">
              <label>Logo da Tela Inicial</label>
              <ImageUpload value={form.splash_logo_url || ''} onChange={v => set('splash_logo_url', v)} />
              <p style={{ fontSize: '0.8rem', color: 'var(--adm-text2)', marginTop: 4 }}>
                Logo exibido no topo da tela inicial. Se vazio, usa o logo geral do site.
              </p>
            </div>

            {splashSub('Textos')}

            <div className="admin-form-row">
              <div className="admin-field">
                <label>Texto do Campo de CEP</label>
                <input
                  value={form.splash_cep_placeholder || ''}
                  onChange={e => set('splash_cep_placeholder', e.target.value)}
                  placeholder="Digite seu CEP"
                />
              </div>
              <div className="admin-field">
                <label>Texto do Botão de Consulta</label>
                <input
                  value={form.splash_cep_button_text || ''}
                  onChange={e => set('splash_cep_button_text', e.target.value)}
                  placeholder="Consultar disponibilidade"
                />
              </div>
            </div>

            <div className="admin-form-row">
              <div className="admin-field">
                <label>Botão — Sou Cliente</label>
                <input
                  value={form.splash_btn_client_text || ''}
                  onChange={e => set('splash_btn_client_text', e.target.value)}
                  placeholder="SOU CLIENTE"
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--adm-text2)' }}>
                  Entra no site sem consultar o CEP.
                </p>
              </div>
              <div className="admin-field">
                <label>Botão — Quero Ser Cliente</label>
                <input
                  value={form.splash_btn_lead_text || ''}
                  onChange={e => set('splash_btn_lead_text', e.target.value)}
                  placeholder="QUERO SER CLIENTE"
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--adm-text2)' }}>
                  Volta o foco para o campo de CEP.
                </p>
              </div>
            </div>

            {splashSub('Cores')}

            <p style={{ fontSize: '0.78rem', color: 'var(--adm-text2)', margin: 0 }}>
              Fundo (usado quando não há papel de parede):
            </p>
            <div className="admin-form-row">
              <div className="admin-field">
                <label>Fundo — Início do Degradê</label>
                <ColorPicker value={form.splash_bg_color1 || '#00123f'} onChange={v => set('splash_bg_color1', v)} />
              </div>
              <div className="admin-field">
                <label>Fundo — Fim do Degradê</label>
                <ColorPicker value={form.splash_bg_color2 || '#005CFF'} onChange={v => set('splash_bg_color2', v)} />
              </div>
            </div>

            <p style={{ fontSize: '0.78rem', color: 'var(--adm-text2)', margin: 0 }}>
              Botão de consulta do CEP:
            </p>
            <div className="admin-form-row">
              <div className="admin-field">
                <label>Cor de Fundo</label>
                <ColorPicker value={form.splash_cep_btn_bg || '#FCB900'} onChange={v => set('splash_cep_btn_bg', v)} />
              </div>
              <div className="admin-field">
                <label>Cor do Texto</label>
                <ColorPicker value={form.splash_cep_btn_color || '#002D72'} onChange={v => set('splash_cep_btn_color', v)} />
              </div>
            </div>

            <p style={{ fontSize: '0.78rem', color: 'var(--adm-text2)', margin: 0 }}>
              Botão “Sou Cliente”:
            </p>
            <div className="admin-form-row">
              <div className="admin-field">
                <label>Cor de Fundo</label>
                <ColorPicker value={form.splash_btn1_bg || '#FFFFFF'} onChange={v => set('splash_btn1_bg', v)} />
              </div>
              <div className="admin-field">
                <label>Cor do Texto</label>
                <ColorPicker value={form.splash_btn1_color || '#002D72'} onChange={v => set('splash_btn1_color', v)} />
              </div>
            </div>

            <div className="admin-field">
              <label>Botão “Quero Ser Cliente” — Texto e Borda</label>
              <ColorPicker value={form.splash_btn2_color || '#FFFFFF'} onChange={v => set('splash_btn2_color', v)} />
              <p style={{ fontSize: '0.75rem', color: 'var(--adm-text2)' }}>
                O fundo deste botão é sempre transparente (formato contornado).
              </p>
            </div>
          </div>
        </div>

        {/* Contato */}
        <div className="admin-settings-card">
          <h3>Contato</h3>
          <div className="admin-form">
            <div className="admin-field">
              <label>WhatsApp Flutuante</label>
              <ToggleSwitch
                value={whatsappEnabled}
                onChange={v => {
                  setWhatsappEnabled(v);
                  if (!v) set('whatsapp_float', '');
                }}
                label={whatsappEnabled ? 'Ativado' : 'Desativado'}
              />
            </div>
            {whatsappEnabled && (
              <div className="admin-field">
                <label>Link do WhatsApp</label>
                <input
                  value={form.whatsapp_float || ''}
                  onChange={e => set('whatsapp_float', e.target.value)}
                  placeholder="https://wa.me/5511999999999"
                />
              </div>
            )}
          </div>
        </div>

        {/* Informacoes Legais */}
        <div className="admin-settings-card">
          <h3>Informacoes Legais</h3>
          <div className="admin-form">
            <div className="admin-field">
              <label>CNPJ</label>
              <input
                value={form.footer_cnpj || ''}
                onChange={e => set('footer_cnpj', e.target.value)}
                placeholder="00.000.000/0001-00"
              />
            </div>
            <div className="admin-field">
              <label>ANATEL</label>
              <input
                value={form.footer_anatel || ''}
                onChange={e => set('footer_anatel', e.target.value)}
                placeholder="Certificado ANATEL"
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ManageSettings;
