import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Sparkles, Rocket, TrendingUp, PartyPopper, ArrowLeft, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { claimService } from '../../lib/database';

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  accidentType: string;
  accidentDate: string;
  accidentDetails: string;
  injuryDescription: string;
  attorneyName: string;
  attorneyFirm: string;
  requestedAmount: string;
  fundingPurpose: string;
}

const STEPS = [
  {
    id: 1,
    title: 'About You',
    emoji: '👤',
    motivationalText: "Let's get to know you!",
    celebration: "Great start! 🎉"
  },
  {
    id: 2,
    title: 'Your Accident',
    emoji: '📋',
    motivationalText: "Tell us what happened",
    celebration: "You're doing amazing! ✨"
  },
  {
    id: 3,
    title: 'Legal Info',
    emoji: '⚖️',
    motivationalText: "Almost there!",
    celebration: "One more step! 🚀"
  },
  {
    id: 4,
    title: 'Funding Details',
    emoji: '💰',
    motivationalText: "Cash is on the way!",
    celebration: "Ready to submit! 🎊"
  },
];

export const ModernApplicationForm: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');

  const [formData, setFormData] = useState<FormData>({
    fullName: user?.user_metadata?.name || '',
    email: user?.email || '',
    phone: user?.user_metadata?.phone || '',
    dateOfBirth: '',
    accidentType: '',
    accidentDate: '',
    accidentDetails: '',
    injuryDescription: '',
    attorneyName: '',
    attorneyFirm: '',
    requestedAmount: '',
    fundingPurpose: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!(formData.fullName && formData.email && formData.phone && formData.dateOfBirth);
      case 2:
        return !!(formData.accidentType && formData.accidentDate && formData.accidentDetails && formData.injuryDescription);
      case 3:
        return !!(formData.attorneyName && formData.attorneyFirm);
      case 4:
        return !!(formData.requestedAmount && formData.fundingPurpose);
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) {
      alert('Please fill in all required fields before continuing.');
      return;
    }

    setSlideDirection('right');
    setTimeout(() => {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2000);
    }, 150);
  };

  const handlePrevious = () => {
    setSlideDirection('left');
    setTimeout(() => {
      setCurrentStep(prev => Math.max(prev - 1, 1));
    }, 150);
  };

  const handleSubmit = async () => {
    if (!validateStep(4)) {
      alert('Please fill in all required fields.');
      return;
    }

    try {
      setLoading(true);

      if (!supabase) {
        throw new Error('Supabase is not configured.');
      }

      let userId = user?.id;

      if (!userId) {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: formData.email,
          password: `temp_${Date.now()}_${Math.random()}`,
          options: {
            data: {
              full_name: formData.fullName,
              phone: formData.phone,
            }
          }
        });

        if (signUpError) throw signUpError;
        userId = signUpData.user?.id;
      }

      if (!userId) throw new Error('Unable to create user session');

      const claimData: any = {
        user_id: userId,
        status: 'new',
        full_name: formData.fullName,
        date_of_birth: formData.dateOfBirth,
        phone: formData.phone,
        email: formData.email,
        accident_date: formData.accidentDate,
        accident_type: formData.accidentType,
        accident_details: formData.accidentDetails,
        injury_description: formData.injuryDescription,
        attorney_name: formData.attorneyName,
        attorney_firm: formData.attorneyFirm,
        requested_amount: parseFloat(formData.requestedAmount),
        funding_purpose: formData.fundingPurpose,
        submitted_at: new Date().toISOString()
      };

      await claimService.createClaim(claimData);

      setShowConfetti(true);

      setTimeout(() => {
        alert('Application submitted successfully! 🎉 We will review your application and contact you soon.');

        if (user?.user_metadata?.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }, 1500);

    } catch (error) {
      console.error('Error submitting application:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Error submitting application: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const progressPercentage = (currentStep / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      {showConfetti && <ConfettiEffect />}

      <div className="max-w-3xl mx-auto">
        {/* Top Navigation */}
        <div className="flex items-center justify-between mb-8 animate-fade-in">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium transition-colors group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              ClaimCashNow
            </span>
          </div>
        </div>

        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 mb-4">
            <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Get Your Cash Now!
            </h1>
            <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse" />
          </div>
          <p className="text-gray-600 text-lg">
            {STEPS[currentStep - 1].motivationalText}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex flex-col items-center flex-1">
                <div className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 ${
                  currentStep > step.id
                    ? 'bg-gradient-to-r from-green-400 to-green-600 scale-110 shadow-lg'
                    : currentStep === step.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 scale-125 shadow-xl animate-pulse'
                    : 'bg-gray-200'
                }`}>
                  {currentStep > step.id ? (
                    <CheckCircle className="w-6 h-6 text-white animate-bounce-in" />
                  ) : (
                    <span className="text-2xl">{step.emoji}</span>
                  )}
                </div>
                <span className={`text-xs mt-2 font-medium transition-colors ${
                  currentStep >= step.id ? 'text-blue-600' : 'text-gray-400'
                }`}>
                  {step.title}
                </span>
                {index < STEPS.length - 1 && (
                  <div className="absolute top-6 left-1/2 w-full h-1 -z-10" style={{ marginLeft: '24px' }}>
                    <div className={`h-full transition-all duration-500 ${
                      currentStep > step.id ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gray-200'
                    }`} style={{ width: 'calc(100% - 48px)' }} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden shadow-inner">
            <div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 transition-all duration-700 ease-out rounded-full"
              style={{ width: `${progressPercentage}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-shimmer" />
            </div>
          </div>

          <div className="text-center mt-2">
            <span className="text-sm font-semibold text-purple-600">
              {Math.round(progressPercentage)}% Complete
            </span>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
          <div className="p-8 sm:p-12">
            <div className={`transition-all duration-300 ${
              slideDirection === 'right' ? 'animate-slide-in-right' : 'animate-slide-in-left'
            }`}>
              {currentStep === 1 && <StepOne formData={formData} handleInputChange={handleInputChange} />}
              {currentStep === 2 && <StepTwo formData={formData} handleInputChange={handleInputChange} />}
              {currentStep === 3 && <StepThree formData={formData} handleInputChange={handleInputChange} />}
              {currentStep === 4 && <StepFour formData={formData} handleInputChange={handleInputChange} />}
            </div>

            {/* Navigation Buttons */}
            <div className="flex gap-4 mt-8">
              {currentStep > 1 && (
                <button
                  onClick={handlePrevious}
                  className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 rounded-2xl font-semibold hover:border-gray-400 hover:bg-gray-50 transition-all duration-300 transform hover:scale-105"
                >
                  ← Previous
                </button>
              )}

              {currentStep < STEPS.length ? (
                <button
                  onClick={handleNext}
                  disabled={!validateStep(currentStep)}
                  className={`flex-1 px-6 py-4 rounded-2xl font-semibold text-white transition-all duration-300 transform hover:scale-105 shadow-lg ${
                    validateStep(currentStep)
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                      : 'bg-gray-300 cursor-not-allowed'
                  }`}
                >
                  Continue →
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={loading || !validateStep(currentStep)}
                  className={`flex-1 px-6 py-4 rounded-2xl font-semibold text-white transition-all duration-300 transform hover:scale-105 shadow-lg ${
                    loading || !validateStep(currentStep)
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 animate-pulse-slow'
                  }`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      🎉 Submit Application
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Motivational Footer */}
        <div className="text-center mt-6 animate-fade-in">
          <p className="text-gray-500 text-sm">
            🔒 Your information is secure and confidential
          </p>
        </div>
      </div>
    </div>
  );
};

const StepOne: React.FC<{ formData: FormData; handleInputChange: (e: any) => void }> = ({ formData, handleInputChange }) => (
  <div className="space-y-6">
    <div className="text-center mb-8">
      <div className="text-5xl mb-3 animate-bounce-in">👋</div>
      <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome!</h2>
      <p className="text-gray-600">Let's start with your basic information</p>
    </div>

    <div className="space-y-5">
      <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name *</label>
        <input
          type="text"
          name="fullName"
          value={formData.fullName}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          placeholder="John Doe"
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          placeholder="john@example.com"
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number *</label>
        <input
          type="tel"
          name="phone"
          value={formData.phone}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          placeholder="(555) 123-4567"
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Date of Birth *</label>
        <input
          type="date"
          name="dateOfBirth"
          value={formData.dateOfBirth}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          required
        />
      </div>
    </div>
  </div>
);

const StepTwo: React.FC<{ formData: FormData; handleInputChange: (e: any) => void }> = ({ formData, handleInputChange }) => (
  <div className="space-y-6">
    <div className="text-center mb-8">
      <div className="text-5xl mb-3 animate-bounce-in">📋</div>
      <h2 className="text-3xl font-bold text-gray-900 mb-2">Tell Us Your Story</h2>
      <p className="text-gray-600">Help us understand what happened</p>
    </div>

    <div className="space-y-5">
      <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Type of Accident *</label>
        <select
          name="accidentType"
          value={formData.accidentType}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          required
        >
          <option value="">Select accident type</option>
          <option value="auto_accident">🚗 Auto Accident</option>
          <option value="slip_and_fall">🚶 Slip and Fall</option>
          <option value="medical_malpractice">🏥 Medical Malpractice</option>
          <option value="workplace_injury">👷 Workplace Injury</option>
          <option value="other">📝 Other</option>
        </select>
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">When Did It Happen? *</label>
        <input
          type="date"
          name="accidentDate"
          value={formData.accidentDate}
          onChange={handleInputChange}
          max={new Date().toISOString().split('T')[0]}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">What Happened? *</label>
        <textarea
          name="accidentDetails"
          value={formData.accidentDetails}
          onChange={handleInputChange}
          rows={4}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg resize-none"
          placeholder="Describe the accident in your own words..."
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Describe Your Injuries *</label>
        <textarea
          name="injuryDescription"
          value={formData.injuryDescription}
          onChange={handleInputChange}
          rows={4}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg resize-none"
          placeholder="What injuries did you sustain?"
          required
        />
      </div>
    </div>
  </div>
);

const StepThree: React.FC<{ formData: FormData; handleInputChange: (e: any) => void }> = ({ formData, handleInputChange }) => (
  <div className="space-y-6">
    <div className="text-center mb-8">
      <div className="text-5xl mb-3 animate-bounce-in">⚖️</div>
      <h2 className="text-3xl font-bold text-gray-900 mb-2">Legal Representation</h2>
      <p className="text-gray-600">Tell us about your attorney</p>
    </div>

    <div className="space-y-5">
      <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Attorney's Name *</label>
        <input
          type="text"
          name="attorneyName"
          value={formData.attorneyName}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          placeholder="Jane Smith"
          required
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Law Firm Name *</label>
        <input
          type="text"
          name="attorneyFirm"
          value={formData.attorneyFirm}
          onChange={handleInputChange}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
          placeholder="Smith & Associates"
          required
        />
      </div>

      <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <div className="flex gap-3">
          <Rocket className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">You're Almost There!</h3>
            <p className="text-blue-700 text-sm">Just one more step and your cash will be on its way! 🚀</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const StepFour: React.FC<{ formData: FormData; handleInputChange: (e: any) => void }> = ({ formData, handleInputChange }) => (
  <div className="space-y-6">
    <div className="text-center mb-8">
      <div className="text-5xl mb-3 animate-bounce-in">💰</div>
      <h2 className="text-3xl font-bold text-gray-900 mb-2">Funding Details</h2>
      <p className="text-gray-600">How much do you need?</p>
    </div>

    <div className="space-y-5">
      <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Requested Amount *</label>
        <div className="relative">
          <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl text-gray-500 font-semibold">$</span>
          <input
            type="number"
            name="requestedAmount"
            value={formData.requestedAmount}
            onChange={handleInputChange}
            className="w-full pl-12 pr-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg"
            placeholder="5,000"
            min="0"
            step="100"
            required
          />
        </div>
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">How Will You Use The Funds? *</label>
        <textarea
          name="fundingPurpose"
          value={formData.fundingPurpose}
          onChange={handleInputChange}
          rows={4}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 text-lg resize-none"
          placeholder="Medical bills, rent, living expenses, etc."
          required
        />
      </div>

      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <div className="flex gap-3">
          <PartyPopper className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-green-900 mb-1">Ready To Submit! 🎉</h3>
            <p className="text-green-700 text-sm">Click submit below and we'll review your application within 24-48 hours!</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const ConfettiEffect: React.FC = () => (
  <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
    {Array.from({ length: 50 }).map((_, i) => (
      <div
        key={i}
        className="absolute animate-confetti"
        style={{
          left: `${Math.random() * 100}%`,
          top: '-10px',
          animationDelay: `${Math.random() * 0.5}s`,
          animationDuration: `${2 + Math.random() * 2}s`,
        }}
      >
        <div
          className="w-3 h-3 rounded-full"
          style={{
            backgroundColor: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'][Math.floor(Math.random() * 5)],
          }}
        />
      </div>
    ))}
  </div>
);
