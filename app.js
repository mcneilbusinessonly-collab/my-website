import { useState, useEffect, useCallback } from 'react';
import Lenis from 'lenis';
import { Toaster, toast } from 'sonner';
import '@/App.css';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Pricing } from './components/Pricing';
import { Comparison } from './components/Comparison';
import { Process } from './components/Process';
import { Footer } from './components/Footer';
import { CheckoutModal } from './components/CheckoutModal';
import { ConsultationModal } from './components/ConsultationModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { IntakeWizard } from './components/IntakeWizard';
import { Confirmation } from './components/Confirmation';
import { AdminDashboard } from './components/AdminDashboard';
import { TIERS, API_URL } from './data';

function App() {
  const [view, setView] = useState(() => (window.location.hash === '#admin' ? 'admin' : 'landing'));
  const [selectedTierId, setSelectedTierId] = useState(null);
  const [consultTierId, setConsultTierId] = useState(null);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [capacity, setCapacity] = useState(null);
  const [client, setClient] = useState(null);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let raf;
    const loop = (t) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);

  const refreshCapacity = useCallback(() => {
    fetch(`${API_URL}/capacity/executive`)
      .then((r) => r.json())
      .then(setCapacity)
      .catch(() => {});
  }, []);

  useEffect(() => { refreshCapacity(); }, [refreshCapacity]);

  const selectedTier = TIERS.find((t) => t.id === selectedTierId) || null;
  const consultTier = TIERS.find((t) => t.id === consultTierId) || null;

  const openPlan = useCallback((tierId) => {
    const tier = TIERS.find((t) => t.id === tierId);
    if (tier?.consultation) {
      setConsultTierId(tierId);
    } else {
      setSelectedTierId(tierId);
    }
  }, []);

  const scrollTo = useCallback((id) => {
    setView('landing');
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  const handlePayment = (form) => {
    setClient(form);
    setView('intake');
    toast.success('Payment confirmed — engagement secured', {
      description: 'Complete your intake questionnaire to brief your strategy team.',
    });
  };

  const handleIntakeSubmit = async (payload) => {
    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier_id: payload.tier.id,
          client_name: payload.client.name,
          client_email: payload.client.email,
          responses: payload.responses,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        payload = { ...payload, orderId: saved.order_id, eta: saved.eta, bookedFor: saved.booked_for };
      }
    } catch (_) {}
    setOrder(payload);
    setView('confirmation');
    refreshCapacity();
  };

  const reset = () => {
    setOrder(null);
    setClient(null);
    setSelectedTierId(null);
    setConsultTierId(null);
    setView('landing');
    window.location.hash = '';
  };

  const exitAdmin = () => {
    window.location.hash = '';
    setView('landing');
  };

  if (view === 'admin') {
    return (
      <div className="App min-h-screen bg-[#0f172a] text-slate-100 antialiased">
        <Toaster theme="dark" position="top-center" richColors />
        <Nav view={view} onGoHome={exitAdmin} onSelectPlan={exitAdmin} />
        <AdminDashboard onExit={exitAdmin} />
      </div>
    );
  }

  return (
    <div className="App min-h-screen bg-[#0f172a] text-slate-100 antialiased">
      <Toaster theme="dark" position="top-center" richColors />
      <Nav
        view={view}
        onGoHome={reset}
        onSelectPlan={() => (view === 'landing' ? scrollTo('pricing') : reset())}
        onTrackOrder={() => setTrackingOpen(true)}
      />

      {view === 'landing' && (
        <>
          <Hero onSelectPlan={() => scrollTo('pricing')} onWhyTemplates={() => scrollTo('comparison')} />
          <Marquee />
          <Pricing onSelectPlan={openPlan} onBuyNow={(id) => setSelectedTierId(id)} capacity={capacity} />
          <Comparison />
          <Process />
          <Footer />
        </>
      )}

      {view === 'intake' && selectedTier && client && (
        <IntakeWizard tier={selectedTier} client={client} onSubmit={handleIntakeSubmit} />
      )}

      {view === 'confirmation' && order && <Confirmation order={order} onReset={reset} />}

      {view === 'landing' && selectedTier && (
        <CheckoutModal
          tier={selectedTier}
          soldOut={selectedTier.capped && capacity?.sold_out_today}
          onClose={() => setSelectedTierId(null)}
          onComplete={handlePayment}
        />
      )}

      {consultTier && <ConsultationModal tier={consultTier} onClose={() => setConsultTierId(null)} />}
      {trackingOpen && <OrderTrackingModal onClose={() => setTrackingOpen(false)} />}
    </div>
  );
}

export default App;
