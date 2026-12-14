import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CarFront,
  CircleParking,
  ClipboardCheck,
  KeyRound,
  ShieldCheck,
  Signal,
} from 'lucide-react';
import Link from 'next/link';

import { ParkingShaderScene } from '@/components/landing/parking-shader';
import { ThemeSelector } from '@/components/landing/theme-selector';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  {
    icon: CircleParking,
    title: 'Know before you park',
    description:
      'See parking zones and space occupancy at a glance, so finding a spot feels simple.',
    label: 'SPACE AVAILABILITY',
  },
  {
    icon: ClipboardCheck,
    title: 'Permits, without the paper trail',
    description:
      'Request a campus permit, follow its status, and keep vehicle details in one place.',
    label: 'DIGITAL PERMITS',
  },
  {
    icon: ShieldCheck,
    title: 'A smoother arrival',
    description:
      'Connected gate and permit tools help campus teams manage access with confidence.',
    label: 'GATE ACCESS',
  },
];

const steps = [
  {
    number: '01',
    icon: CarFront,
    title: 'Add your vehicle',
    description: 'Register your vehicle securely with your campus account.',
  },
  {
    number: '02',
    icon: KeyRound,
    title: 'Request a permit',
    description:
      'Send a permit request and follow its progress from your dashboard.',
  },
  {
    number: '03',
    icon: BadgeCheck,
    title: 'Arrive ready',
    description:
      'Find your zone and let campus teams verify access at the gate.',
  },
];

export function LandingPage() {
  return (
    <main className='landing-page'>
      <header className='landing-header'>
        <Link aria-label='SCMPS home' className='landing-brand' href='/'>
          <span className='brand-mark'>
            <CircleParking aria-hidden='true' />
          </span>
          <span className='brand-name'>
            <span className='brand-title'>
              SCMPS<span>.</span>
            </span>
            <small>SMART CAMPUS PARKING</small>
          </span>
        </Link>

        <nav aria-label='Main navigation' className='landing-nav'>
          <Link href='#platform'>Platform</Link>
          <Link href='#how-it-works'>How it works</Link>
        </nav>

        <div className='landing-header-actions'>
          <ThemeSelector />
          <Link
            className={buttonVariants({
              variant: 'ghost',
              className: 'landing-login-link',
            })}
            href='/login'
          >
            Sign in
          </Link>
          <Link
            className={buttonVariants({
              size: 'lg',
              className: 'landing-header-cta',
            })}
            href='/register'
          >
            Get started <ArrowUpRight aria-hidden='true' />
          </Link>
        </div>
      </header>

      <section aria-labelledby='hero-title' className='landing-hero'>
        <div aria-hidden='true' className='hero-grid' />
        <div aria-hidden='true' className='hero-ambient hero-ambient-left' />
        <div aria-hidden='true' className='hero-ambient hero-ambient-right' />
        <div className='hero-inner'>
          <div className='hero-copy'>
            <Badge className='hero-eyebrow' variant='outline'>
              <Signal aria-hidden='true' />
              THE CAMPUS, IN SYNC
            </Badge>
            <h1 id='hero-title'>
              <span className='hero-heading-line'>Your campus.</span>
              <span className='hero-heading-line hero-heading-accent'>
                Moving better.
              </span>
            </h1>
            <p className='hero-description'>
              Less circling. Less guesswork. A smarter way to connect campus
              parking, permits, and access — all in one place.
            </p>
            <div className='hero-actions'>
              <Link
                className={buttonVariants({
                  size: 'lg',
                  className: 'hero-primary-cta',
                })}
                href='/register'
              >
                Get started <ArrowRight aria-hidden='true' />
              </Link>
              <Link className='hero-secondary-cta' href='#platform'>
                Explore the platform <ArrowDown aria-hidden='true' />
              </Link>
            </div>
            <div className='hero-trust-note'>
              <ShieldCheck aria-hidden='true' />
              <span>Designed for your whole campus community</span>
            </div>
          </div>
          <div className='hero-art '>
            <ParkingShaderScene />
          </div>
        </div>
        <div aria-hidden='true' className='hero-bottom-line'>
          <span />
        </div>
      </section>

      <section
        aria-labelledby='platform-title'
        className='landing-platform'
        id='platform'
      >
        <div className='section-heading'>
          <Badge className='section-eyebrow' variant='outline'>
            A CLEARER WAY TO PARK
          </Badge>
          <h2 id='platform-title'>
            The little things that make
            <br className='desktop-break' /> a <span>better arrival.</span>
          </h2>
          <p>
            One thoughtful platform for the people who park, and the teams who
            keep campus moving.
          </p>
        </div>
        <div className='feature-grid'>
          {features.map(({ icon: Icon, title, description, label }, index) => (
            <Card className='feature-card' key={title}>
              <CardHeader className='feature-card-header'>
                <span className={`feature-icon feature-icon-${index + 1}`}>
                  <Icon aria-hidden='true' />
                </span>
                <span className='feature-index'>0{index + 1}</span>
              </CardHeader>
              <CardContent className='feature-card-body'>
                <span className='feature-label'>{label}</span>
                <CardTitle className='feature-title'>{title}</CardTitle>
                <p className='feature-description'>{description}</p>
                <span aria-hidden='true' className='feature-link'>
                  Built for campus <ArrowUpRight />
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby='steps-title'
        className='landing-steps'
        id='how-it-works'
      >
        <div className='steps-intro'>
          <Badge className='steps-eyebrow' variant='outline'>
            <span className='live-dot' />
            SIMPLE FROM THE START
          </Badge>
          <h2 id='steps-title'>
            Park smarter,
            <br />
            <span>step by step.</span>
          </h2>
          <p>
            Everything you need to get campus-ready, with fewer hoops and
            clearer next steps.
          </p>
          <Link className='steps-text-link' href='/register'>
            Create your account <ArrowRight aria-hidden='true' />
          </Link>
        </div>
        <div className='steps-list'>
          {steps.map(({ number, icon: Icon, title, description }) => (
            <div className='step-row' key={number}>
              <span className='step-number'>{number}</span>
              <span className='step-icon'>
                <Icon aria-hidden='true' />
              </span>
              <div className='step-copy'>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <ArrowUpRight aria-hidden='true' className='step-arrow' />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby='closing-title' className='landing-closing'>
        <div aria-hidden='true' className='closing-glow' />
        <div className='closing-icon'>
          <CarFront aria-hidden='true' />
        </div>
        <div className='closing-copy'>
          <span>MAKE YOUR NEXT ARRIVAL A BETTER ONE</span>
          <h2 id='closing-title'>Campus parking, with a plan.</h2>
        </div>
        <Link
          className={buttonVariants({
            size: 'lg',
            className: 'closing-cta',
          })}
          href='/register'
        >
          Create your account <ArrowRight aria-hidden='true' />
        </Link>
      </section>

      <footer className='landing-footer'>
        <Link
          aria-label='SCMPS home'
          className='landing-brand footer-brand'
          href='/'
        >
          <span className='brand-mark'>
            <CircleParking aria-hidden='true' />
          </span>
          <span className='brand-name'>
            <span className='brand-title'>
              SCMPS<span>.</span>
            </span>
            <small>SMART CAMPUS PARKING</small>
          </span>
        </Link>
        <p>Smart Campus Management and Parking System</p>
        <div className='footer-links'>
          <Link href='/login'>Sign in</Link>
          <Link href='/register'>Create account</Link>
        </div>
        <span className='footer-copyright'>© SCMPS</span>
      </footer>
    </main>
  );
}
