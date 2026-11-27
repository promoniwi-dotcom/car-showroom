import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_BANNERS,
  INITIAL_CHATBOT_SETTINGS,
  INITIAL_FAQS,
  INITIAL_SITE_SETTINGS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_TESTIMONIALS,
} from '../mocks/seedData';
import type {
  Banner,
  ChatbotSettings,
  FaqItem,
  SiteSettings,
  TeamMember,
  Testimonial,
} from '../types/database';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

interface SiteBootstrapState {
  siteSettings: SiteSettings;
  chatbotSettings: ChatbotSettings;
  banners: Banner[];
  testimonials: Testimonial[];
  teamMembers: TeamMember[];
  faqs: FaqItem[];
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteBootstrapState | null>(null);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  const [chatbotSettings, setChatbotSettings] = useState<ChatbotSettings>(INITIAL_CHATBOT_SETTINGS);
  const [banners, setBanners] = useState<Banner[]>(INITIAL_BANNERS);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(INITIAL_TESTIMONIALS);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(INITIAL_TEAM_MEMBERS);
  const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      if (isSupabaseConfigured && supabase) {
        const [sRes, cRes, bRes, tRes, mRes, fRes] = await Promise.all([
          supabase.from('site_settings').select('*').eq('id', 1).single(),
          supabase.from('chatbot_settings').select('*').eq('id', 1).single(),
          supabase.from('banners').select('*').eq('is_active', true).order('sort_order'),
          supabase.from('testimonials').select('*').eq('is_published', true).order('sort_order'),
          supabase.from('team_members').select('*').eq('is_active', true).order('sort_order'),
          supabase.from('faqs').select('*').eq('is_enabled', true).order('sort_order'),
        ]);
        if (sRes.data) setSiteSettings(sRes.data as SiteSettings);
        if (cRes.data) setChatbotSettings(cRes.data as ChatbotSettings);
        if (bRes.data) setBanners(bRes.data as Banner[]);
        if (tRes.data) setTestimonials(tRes.data as Testimonial[]);
        if (mRes.data) setTeamMembers(mRes.data as TeamMember[]);
        if (fRes.data) setFaqs(fRes.data as FaqItem[]);
      } else {
        const res = await fetch('/api/public/bootstrap');
        if (!res.ok) throw new Error('Unable to load showroom settings.');
        const data = await res.json();
        if (data.site_settings) setSiteSettings(data.site_settings);
        if (data.chatbot_settings) setChatbotSettings(data.chatbot_settings);
        if (data.banners) setBanners(data.banners);
        if (data.testimonials) setTestimonials(data.testimonials);
        if (data.team_members) setTeamMembers(data.team_members);
        if (data.faqs) setFaqs(data.faqs);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load showroom settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  return (
    <SiteSettingsContext.Provider
      value={{
        siteSettings,
        chatbotSettings,
        banners,
        testimonials,
        teamMembers,
        faqs,
        loading,
        error,
        refreshBootstrap,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  return ctx;
}
