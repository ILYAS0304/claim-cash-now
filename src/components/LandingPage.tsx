import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Shield, Clock, DollarSign, CheckCircle, Star,
  Zap, Users, Award, TrendingUp, Phone, Mail, MapPin,
  ChevronRight, Sparkles, BadgeCheck, FileText, CreditCard,
  BarChart3, Globe, Lock, Heart, ChevronDown, HelpCircle
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onSignIn }) => {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* Modern Header */}
      <header className={`fixed w-full top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-lg shadow-lg'
          : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div
              onClick={() => navigate('/')}
              className="flex items-center gap-3 group cursor-pointer"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity" />
                <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ClaimCashNow
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#how-it-works" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">
                How It Works
              </a>
              <a href="#benefits" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">
                Benefits
              </a>
              <a href="#testimonials" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">
                Reviews
              </a>
              <a href="#faq" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">
                FAQ
              </a>
            </nav>

            <div className="flex items-center gap-4">
              <button
                onClick={onSignIn}
                className="text-gray-700 hover:text-blue-600 font-semibold transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/apply')}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2.5 rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Apply Now
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section with Gradient Background */}
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50" />
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
          <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-400 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        </div>

        <div className="relative max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left animate-fade-in">
              <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full mb-6 shadow-lg">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                <span className="text-sm font-semibold text-gray-700">Trusted by 10,000+ Claimants</span>
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
                Get Cash for Your
                <span className="block mt-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-gradient">
                  Legal Settlement
                </span>
              </h1>

              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Don't wait years for your case to settle. Get the financial support you need today
                with fast, risk-free pre-settlement funding. No credit checks, no monthly payments.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <button
                  onClick={() => navigate('/apply')}
                  className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 shadow-2xl hover:shadow-3xl transform hover:scale-105 flex items-center justify-center"
                >
                  Apply in 5 Minutes
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                  className="group border-2 border-gray-300 hover:border-purple-600 text-gray-700 hover:text-purple-600 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:shadow-lg flex items-center justify-center"
                >
                  See How It Works
                  <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              <div className="flex items-center gap-8 justify-center lg:justify-start text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>No Credit Check</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>24hr Approval</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>Zero Risk</span>
                </div>
              </div>
            </div>

            {/* Right Content - Stats Cards */}
            <div className="relative animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="grid grid-cols-2 gap-4">
                <StatsCard
                  icon={<DollarSign className="w-8 h-8 text-white" />}
                  value="$50M+"
                  label="Funded"
                  gradient="from-emerald-500 to-teal-500"
                  delay="0.1s"
                />
                <StatsCard
                  icon={<Users className="w-8 h-8 text-white" />}
                  value="10,000+"
                  label="Happy Clients"
                  gradient="from-blue-500 to-cyan-500"
                  delay="0.2s"
                />
                <StatsCard
                  icon={<Clock className="w-8 h-8 text-white" />}
                  value="24 hrs"
                  label="Avg Approval"
                  gradient="from-purple-500 to-pink-500"
                  delay="0.3s"
                />
                <StatsCard
                  icon={<Award className="w-8 h-8 text-white" />}
                  value="4.9/5"
                  label="Rating"
                  gradient="from-orange-500 to-red-500"
                  delay="0.4s"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-12 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-60">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-6 h-6 text-blue-600" />
              <span className="font-semibold text-gray-700">BBB Accredited</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-6 h-6 text-green-600" />
              <span className="font-semibold text-gray-700">256-bit Encryption</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-purple-600" />
              <span className="font-semibold text-gray-700">ALTA Member</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-6 h-6 text-yellow-500 fill-current" />
              <span className="font-semibold text-gray-700">1000+ 5-Star Reviews</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Get Your Cash in
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600"> 4 Simple Steps</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our streamlined process gets you funded fast with minimal hassle
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                icon: <FileText className="w-8 h-8" />,
                title: 'Apply Online',
                description: 'Complete our simple 5-minute application form with your case details',
                color: 'from-blue-500 to-cyan-500'
              },
              {
                step: '02',
                icon: <BarChart3 className="w-8 h-8" />,
                title: 'Quick Review',
                description: 'Our experts review your case and contact your attorney for details',
                color: 'from-purple-500 to-pink-500'
              },
              {
                step: '03',
                icon: <BadgeCheck className="w-8 h-8" />,
                title: 'Get Approved',
                description: 'Receive approval typically within 24 hours with transparent terms',
                color: 'from-emerald-500 to-teal-500'
              },
              {
                step: '04',
                icon: <CreditCard className="w-8 h-8" />,
                title: 'Receive Funds',
                description: 'Money deposited directly to your account within 24-48 hours',
                color: 'from-orange-500 to-red-500'
              }
            ].map((item, index) => (
              <ProcessCard key={index} {...item} delay={`${index * 0.1}s`} />
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Why Choose ClaimCashNow?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Industry-leading benefits that put your needs first
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Zap className="w-8 h-8 text-yellow-500" />,
                title: 'Lightning Fast Approval',
                description: 'Get approved in as little as 24 hours. We value your time and move quickly.',
                gradient: 'from-yellow-400 to-orange-500'
              },
              {
                icon: <Shield className="w-8 h-8 text-blue-500" />,
                title: 'Zero Risk to You',
                description: 'Only pay us back if you win. If you lose your case, you owe nothing.',
                gradient: 'from-blue-400 to-cyan-500'
              },
              {
                icon: <DollarSign className="w-8 h-8 text-green-500" />,
                title: 'No Hidden Fees',
                description: 'Transparent pricing with no surprise charges. What you see is what you get.',
                gradient: 'from-green-400 to-emerald-500'
              },
              {
                icon: <Lock className="w-8 h-8 text-purple-500" />,
                title: 'Bank-Level Security',
                description: 'Your data is protected with 256-bit encryption and secure servers.',
                gradient: 'from-purple-400 to-pink-500'
              },
              {
                icon: <Globe className="w-8 h-8 text-indigo-500" />,
                title: 'Nationwide Service',
                description: 'We serve clients across all 50 states with local expertise.',
                gradient: 'from-indigo-400 to-blue-500'
              },
              {
                icon: <Heart className="w-8 h-8 text-rose-500" />,
                title: 'Compassionate Support',
                description: 'Dedicated team members who understand what you are going through.',
                gradient: 'from-rose-400 to-red-500'
              }
            ].map((benefit, index) => (
              <BenefitCard key={index} {...benefit} delay={`${index * 0.1}s`} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Loved by Thousands
            </h2>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Real stories from real people who got the help they needed
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah Johnson',
                role: 'Auto Accident Claim',
                image: '👩',
                text: 'ClaimCashNow was a lifesaver! I got approved in less than 24 hours and the money helped me cover my medical bills while waiting for my settlement. The process was incredibly smooth and the team was so supportive.',
                rating: 5
              },
              {
                name: 'Michael Rodriguez',
                role: 'Workplace Injury',
                image: '👨',
                text: 'I was skeptical at first, but they exceeded all my expectations. No credit check, no monthly payments, and the approval was lightning fast. I highly recommend ClaimCashNow to anyone in need.',
                rating: 5
              },
              {
                name: 'Lisa Chen',
                role: 'Medical Malpractice',
                image: '👩‍⚕️',
                text: 'The transparency and honesty were refreshing. No hidden fees, clear terms, and genuine care for my situation. They made a difficult time much easier. Thank you ClaimCashNow!',
                rating: 5
              }
            ].map((testimonial, index) => (
              <TestimonialCard key={index} {...testimonial} delay={`${index * 0.1}s`} />
            ))}
          </div>

          <div className="text-center mt-12">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-full">
              <Star className="w-5 h-5 text-yellow-400 fill-current" />
              <span className="font-semibold">4.9/5 Average Rating from 1,000+ Reviews</span>
            </div>
          </div>
        </div>
      </section>

      {/* Case Types */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              We Fund All Types of Cases
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              No matter your legal situation, we're here to help
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '🚗', title: 'Auto Accidents', desc: 'Car, truck, motorcycle collisions' },
              { icon: '🏥', title: 'Medical Malpractice', desc: 'Hospital negligence cases' },
              { icon: '👷', title: 'Workplace Injuries', desc: 'On-the-job accident claims' },
              { icon: '🏢', title: 'Slip & Fall', desc: 'Premises liability cases' },
              { icon: '⚖️', title: 'Personal Injury', desc: 'All types of injury claims' },
              { icon: '🏗️', title: 'Construction Accidents', desc: 'Building site injuries' },
              { icon: '🐕', title: 'Dog Bites', desc: 'Animal attack injuries' },
              { icon: '📦', title: 'Product Liability', desc: 'Defective product cases' }
            ].map((caseType, index) => (
              <CaseTypeCard key={index} {...caseType} delay={`${index * 0.05}s`} />
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 mb-4">
              <HelpCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-xl text-gray-600">
              Everything you need to know about pre-settlement funding
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                question: 'What is pre-settlement funding?',
                answer: 'Pre-settlement funding, also known as lawsuit funding or legal funding, is a cash advance on your pending legal settlement. It provides you with immediate financial support while you wait for your case to settle, without any monthly payments or credit checks.'
              },
              {
                question: 'How quickly can I get funded?',
                answer: 'Most applications are approved within 24 hours. Once approved, funds are typically deposited directly into your bank account within 24-48 hours. In urgent cases, we can expedite the process for same-day funding.'
              },
              {
                question: 'What if I lose my case?',
                answer: 'Pre-settlement funding is non-recourse, which means you only repay if you win your case. If you lose or your case is dismissed, you owe us nothing. This is completely risk-free funding for you.'
              },
              {
                question: 'Do you check my credit score?',
                answer: 'No! We do not check your credit score or credit history. Your approval is based solely on the strength of your legal case, not your personal financial situation or credit rating.'
              },
              {
                question: 'What types of cases do you fund?',
                answer: 'We fund a wide variety of cases including auto accidents, workplace injuries, slip and fall accidents, medical malpractice, personal injury claims, wrongful death cases, and many other types of legal claims.'
              },
              {
                question: 'How much can I borrow?',
                answer: 'Funding amounts vary based on the details and potential value of your case. We typically provide advances ranging from $500 to $500,000. The exact amount depends on factors like injury severity, liability, and expected settlement value.'
              },
              {
                question: 'Will this affect my settlement amount?',
                answer: 'No, pre-settlement funding does not reduce your settlement amount. You will still receive the full settlement your case is worth. You only repay the advance plus fees from your final settlement proceeds.'
              },
              {
                question: 'Do I need a lawyer to apply?',
                answer: 'Yes, you must be represented by an attorney to qualify for pre-settlement funding. We work directly with your attorney to evaluate your case and process your application efficiently.'
              },
              {
                question: 'Are there any monthly payments?',
                answer: 'No! There are absolutely no monthly payments. You only repay when your case settles. This means no financial pressure while you wait for your settlement.'
              },
              {
                question: 'What are the fees and interest rates?',
                answer: 'Our rates are competitive and transparent. Fees depend on factors like funding amount and how long your case takes to settle. We provide clear, upfront pricing with no hidden fees. You will know exactly what you owe before accepting the funds.'
              },
              {
                question: 'Can I get additional funding?',
                answer: 'Yes! If you need more money while waiting for your case to settle, you can apply for additional funding. Many of our clients receive multiple advances throughout their case.'
              },
              {
                question: 'Is my information confidential?',
                answer: 'Absolutely. We use bank-level 256-bit encryption to protect your personal and case information. Your data is completely confidential and secure.'
              }
            ].map((faq, index) => (
              <FAQItem
                key={index}
                question={faq.question}
                answer={faq.answer}
                isOpen={openFAQ === index}
                onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
                delay={`${index * 0.05}s`}
              />
            ))}
          </div>

          <div className="mt-12 text-center">
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8 border border-blue-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Still Have Questions?</h3>
              <p className="text-gray-600 mb-6">
                Our friendly team is here to help answer any questions you may have.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="tel:1-800-CASH-NOW"
                  className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  <Phone className="w-5 h-5" />
                  Call 1-800-CASH-NOW
                </a>
                <a
                  href="mailto:info@claimcashnow.com"
                  className="inline-flex items-center justify-center gap-2 border-2 border-gray-300 hover:border-blue-600 text-gray-700 hover:text-blue-600 px-6 py-3 rounded-xl font-semibold transition-all duration-300"
                >
                  <Mail className="w-5 h-5" />
                  Email Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <Sparkles className="w-12 h-12 text-yellow-300 mx-auto mb-6 animate-pulse" />
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Get Your Cash?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join thousands of satisfied clients who received fast, risk-free funding for their legal settlements
          </p>
          <button
            onClick={() => navigate('/apply')}
            className="group bg-white text-blue-600 hover:bg-gray-100 px-10 py-5 rounded-2xl font-bold text-xl transition-all duration-300 shadow-2xl hover:shadow-3xl transform hover:scale-105 inline-flex items-center"
          >
            Start Your Application Now
            <ArrowRight className="ml-3 w-6 h-6 group-hover:translate-x-1 transition-transform" />
          </button>
          <p className="mt-6 text-blue-100 text-sm">
            ✓ No credit check  ✓ No monthly payments  ✓ Only pay if you win
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold">ClaimCashNow</span>
              </div>
              <p className="text-gray-400 mb-6">
                Fast, secure, and risk-free pre-settlement funding for your legal claim.
              </p>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 bg-gray-800 hover:bg-blue-600 rounded-lg flex items-center justify-center transition-colors">
                  <span className="text-xl">𝕏</span>
                </a>
                <a href="#" className="w-10 h-10 bg-gray-800 hover:bg-blue-600 rounded-lg flex items-center justify-center transition-colors">
                  <span className="text-xl">f</span>
                </a>
                <a href="#" className="w-10 h-10 bg-gray-800 hover:bg-blue-600 rounded-lg flex items-center justify-center transition-colors">
                  <span className="text-xl">in</span>
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">Services</h3>
              <ul className="space-y-3 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Auto Accidents</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Medical Malpractice</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Workplace Injuries</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Slip & Fall</a></li>
                <li><a href="#" className="hover:text-white transition-colors">All Case Types</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">Company</h3>
              <ul className="space-y-3 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">Contact</h3>
              <ul className="space-y-3 text-gray-400">
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>1-800-CASH-NOW</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>info@claimcashnow.com</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>New York, NY</span>
                </li>
              </ul>
              <div className="mt-6">
                <h4 className="font-semibold mb-2">Legal</h4>
                <ul className="space-y-2 text-gray-400 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Compliance</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p className="mb-2">&copy; 2024 ClaimCashNow. All rights reserved.</p>
            <p className="text-sm">
              Pre-settlement funding is non-recourse, meaning you only repay if you win your case.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

const StatsCard: React.FC<{ icon: React.ReactNode; value: string; label: string; gradient: string; delay: string }> =
  ({ icon, value, label, gradient, delay }) => (
  <div
    className="bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <div className={`inline-flex p-3 rounded-xl bg-gradient-to-r ${gradient} mb-3`}>
      {icon}
    </div>
    <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
    <div className="text-sm text-gray-600 font-medium">{label}</div>
  </div>
);

const ProcessCard: React.FC<{ step: string; icon: React.ReactNode; title: string; description: string; color: string; delay: string }> =
  ({ step, icon, title, description, color, delay }) => (
  <div
    className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <div className="absolute -top-4 -left-4 w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center font-bold text-white shadow-lg">
      {step}
    </div>
    <div className={`inline-flex p-4 rounded-xl bg-gradient-to-r ${color} text-white mb-4 group-hover:scale-110 transition-transform`}>
      {icon}
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </div>
);

const BenefitCard: React.FC<{ icon: React.ReactNode; title: string; description: string; gradient: string; delay: string }> =
  ({ icon, title, description, gradient, delay }) => (
  <div
    className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border border-gray-100 animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-r ${gradient} opacity-10 group-hover:opacity-20 transition-opacity mb-4`} />
    <div className="absolute top-8 left-8">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-3 mt-8">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </div>
);

const TestimonialCard: React.FC<{ name: string; role: string; image: string; text: string; rating: number; delay: string }> =
  ({ name, role, image, text, rating, delay }) => (
  <div
    className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 hover:bg-white/20 transition-all duration-300 animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <div className="flex items-center gap-1 mb-4">
      {Array.from({ length: rating }).map((_, i) => (
        <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
      ))}
    </div>
    <p className="text-white/90 mb-6 leading-relaxed italic">"{text}"</p>
    <div className="flex items-center gap-4">
      <div className="text-4xl">{image}</div>
      <div>
        <div className="font-bold text-white">{name}</div>
        <div className="text-blue-200 text-sm">{role}</div>
      </div>
    </div>
  </div>
);

const CaseTypeCard: React.FC<{ icon: string; title: string; desc: string; delay: string }> =
  ({ icon, title, desc, delay }) => (
  <div
    className="group bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6 border border-gray-100 hover:border-purple-300 hover:shadow-xl transition-all duration-300 transform hover:scale-105 animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <div className="text-4xl mb-4">{icon}</div>
    <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-600 text-sm">{desc}</p>
  </div>
);

const FAQItem: React.FC<{
  question: string;
  answer: string;
  isOpen: boolean;
  onClick: () => void;
  delay: string;
}> = ({ question, answer, isOpen, onClick, delay }) => (
  <div
    className="bg-white rounded-2xl border border-gray-200 hover:border-blue-300 transition-all duration-300 overflow-hidden animate-fade-in"
    style={{ animationDelay: delay }}
  >
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-6 text-left hover:bg-gray-50 transition-colors"
    >
      <h3 className="text-lg font-semibold text-gray-900 pr-8">{question}</h3>
      <ChevronDown
        className={`w-6 h-6 text-blue-600 flex-shrink-0 transition-transform duration-300 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    <div
      className={`overflow-hidden transition-all duration-300 ${
        isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
      }`}
    >
      <div className="px-6 pb-6">
        <p className="text-gray-600 leading-relaxed">{answer}</p>
      </div>
    </div>
  </div>
);
