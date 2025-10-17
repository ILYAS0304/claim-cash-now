import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle, DollarSign, User, Calendar, FileText, Building, CreditCard, Upload, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { claimService, documentService, applicationProgressService } from '../../lib/database';
import type { ClaimApplication } from '../../types';

interface ApplicationStep {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  current: boolean;
}

export const NewApplicationForm: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [applicationId, setApplicationId] = useState<string>('');
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  const [formData, setFormData] = useState({
    // Personal Information (Step 1) - Skip if user is logged in
    fullName: user?.user_metadata?.name || '',
    dateOfBirth: '',
    phone: user?.user_metadata?.phone || '',
    email: user?.email || '',
    password: '', // Add password field for non-logged in users
    address: '',
    city: '',
    state: '',
    zipCode: '',
    
    // Accident Information (Step 2)
    accidentDate: '',
    accidentType: '',
    accidentLocation: '',
    accidentDetails: '',
    injuryDescription: '',
    medicalTreatment: '',
    estimatedSettlement: '',
    
    // Legal Representation (Step 3)
    attorneyName: '',
    attorneyFirm: '',
    attorneyEmail: '',
    attorneyPhone: '',
    
    // Funding Request (Step 4)
    requestedAmount: '',
    fundingPurpose: ''
  });

  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  useEffect(() => {
    if (user) {
      loadSavedProgress();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      const timeoutId = setTimeout(() => {
        autoSaveProgress();
      }, 2000);

      return () => clearTimeout(timeoutId);
    }
  }, [formData, currentStep, user]);

  const loadSavedProgress = async () => {
    if (!user) return;

    try {
      const progress = await applicationProgressService.getProgress(user.id);
      if (progress) {
        setCurrentStep(progress.current_step);
        setFormData(progress.step_data);
        setLastSaved(new Date(progress.updated_at));
      }
    } catch (error) {
      console.error('Error loading saved progress:', error);
    }
  };

  const autoSaveProgress = async () => {
    if (!user) return;

    try {
      setAutoSaving(true);
      await applicationProgressService.saveProgress(user.id, currentStep, formData);
      setLastSaved(new Date());
    } catch (error) {
      console.error('Error autosaving progress:', error);
    } finally {
      setAutoSaving(false);
    }
  };

  const steps: ApplicationStep[] = [
    ...(user ? [] : [{
      id: 1,
      title: 'Personal Information',
      description: 'Basic personal details',
      completed: false,
      current: currentStep === 1
    }]),
    {
      id: user ? 1 : 2,
      title: 'Accident Information',
      description: 'Details about your accident',
      completed: false,
      current: currentStep === (user ? 1 : 2)
    },
    {
      id: user ? 2 : 3,
      title: 'Legal Representation',
      description: 'Your attorney information',
      completed: false,
      current: currentStep === (user ? 2 : 3)
    },
    {
      id: user ? 3 : 4,
      title: 'Funding Request',
      description: 'Amount and purpose',
      completed: false,
      current: currentStep === (user ? 3 : 4)
    },
    {
      id: user ? 4 : 5,
      title: 'Documents',
      description: 'Upload supporting documents',
      completed: false,
      current: currentStep === (user ? 4 : 5)
    },
    {
      id: user ? 5 : 6,
      title: 'Review & Submit',
      description: 'Review and submit application',
      completed: false,
      current: currentStep === (user ? 5 : 6)
    }
  ];

  const totalSteps = steps.length;
  const maxStep = user ? 5 : 6;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        if (user) {
          // Claimant & Accident Information (when admin is logged in)
          return !!(formData.fullName && formData.phone && formData.accidentDate && formData.accidentType && formData.accidentDetails && formData.injuryDescription);
        } else {
          // Personal Information
          return !!(formData.fullName && formData.dateOfBirth && formData.phone && formData.email && formData.password && formData.address && formData.city && formData.state && formData.zipCode);
        }
      case 2:
        if (user) {
          // Legal Representation
          return !!(formData.attorneyName && formData.attorneyFirm);
        } else {
          // Accident Information
          return !!(formData.accidentDate && formData.accidentType && formData.accidentDetails && formData.injuryDescription);
        }
      case 3:
        if (user) {
          // Funding Request
          return !!(formData.requestedAmount && formData.fundingPurpose);
        } else {
          // Legal Representation
          return !!(formData.attorneyName && formData.attorneyFirm);
        }
      case 4:
        if (user) {
          // Documents - optional
          return true;
        } else {
          // Funding Request
          return !!(formData.requestedAmount && formData.fundingPurpose);
        }
      case 5:
        // Documents or Review - always valid
        return true;
      case 6:
        // Review - always valid
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, maxStep));
    } else {
      alert('Please fill in all required fields before proceeding.');
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    console.log('Starting application submission...');
    console.log('User:', user);
    console.log('Form data:', formData);
    
    // Validate required fields and dates
    const requiredFields = {
      fullName: formData.fullName || user?.user_metadata?.name || '',
      accidentDate: formData.accidentDate,
      accidentType: formData.accidentType,
      accidentDetails: formData.accidentDetails,
      injuryDescription: formData.injuryDescription,
      attorneyName: formData.attorneyName,
      attorneyFirm: formData.attorneyFirm,
      requestedAmount: formData.requestedAmount,
      fundingPurpose: formData.fundingPurpose
    };

    // Check for missing required fields
    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => !value || value.toString().trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      alert(`Please fill in the following required fields: ${missingFields.join(', ')}`);
      return;
    }

    // Validate date format
    if (!formData.accidentDate || formData.accidentDate === '') {
      alert('Please select a valid accident date.');
      return;
    }

    // Validate date of birth if provided
    if (!user && formData.dateOfBirth && formData.dateOfBirth === '') {
      alert('Please select a valid date of birth.');
      return;
    }

    let userId = user?.id;
    
    // If user is not logged in, create a temporary user account
    if (!user && formData.email && formData.password) {
      console.log('Creating new user account...');
      try {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: formData.email.trim(),
          password: formData.password.trim(),
          options: {
            data: {
              full_name: formData.fullName.trim(),
              name: formData.fullName.trim(),
              phone: formData.phone.trim(),
              role: 'claimant'
            },
            emailRedirectTo: undefined
          }
        });

        if (authError) {
          console.error('Auth error:', authError);
          throw authError;
        }

        console.log('User created successfully:', authData);
        userId = authData.user?.id;

        if (!userId) {
          throw new Error('User ID not returned from signup');
        }

        // Create profile for the new user
        try {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              user_id: userId,
              email: formData.email.trim(),
              full_name: formData.fullName.trim(),
              phone: formData.phone.trim(),
              role: 'claimant',
              date_of_birth: formData.dateOfBirth || null,
              address: formData.address || null,
              city: formData.city || null,
              state: formData.state || null,
              zip_code: formData.zipCode || null
            });

          if (profileError) {
            console.error('Error creating profile:', profileError);
            // Don't fail the entire submission if profile creation fails
          }
        } catch (profileErr) {
          console.error('Profile creation error:', profileErr);
        }
      } catch (error) {
        console.error('Error creating user account:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        alert(`Error creating account: ${errorMessage}`);
        return;
      }
    }
    
    if (!userId) {
      console.error('No user ID available');
      alert('Please sign in or provide account details to submit your application.');
      return;
    }

    try {
      setLoading(true);
      console.log('Creating claim application...');
      console.log('Supabase client exists?', !!supabase);

      if (!supabase) {
        throw new Error('Supabase is not configured. Please check your environment variables.');
      }

      // Ensure all required fields are filled
      const fullName = formData.fullName?.trim() || user?.user_metadata?.full_name || user?.user_metadata?.name || '';
      const phone = formData.phone?.trim() || user?.user_metadata?.phone || user?.phone || '';
      const email = formData.email?.trim() || user?.email || '';

      if (!fullName || !phone || !email) {
        alert('Missing required fields: full name, phone, or email. Please check your form.');
        setLoading(false);
        return;
      }

      // Create the claim application
      const claimData: any = {
        user_id: userId,
        status: 'new',
        full_name: fullName,
        date_of_birth: formData.dateOfBirth || null,
        phone: phone,
        email: email,
        address: formData.address || null,
        city: formData.city || null,
        state: formData.state || null,
        zip_code: formData.zipCode || null,
        accident_date: formData.accidentDate,
        accident_type: formData.accidentType,
        accident_location: formData.accidentLocation || null,
        accident_details: formData.accidentDetails,
        injury_description: formData.injuryDescription,
        medical_treatment: formData.medicalTreatment || null,
        estimated_settlement: formData.estimatedSettlement ? parseFloat(formData.estimatedSettlement) : null,
        attorney_name: formData.attorneyName || null,
        attorney_firm: formData.attorneyFirm || null,
        attorney_email: formData.attorneyEmail || null,
        attorney_phone: formData.attorneyPhone || null,
        requested_amount: formData.requestedAmount ? parseFloat(formData.requestedAmount) : null,
        funding_purpose: formData.fundingPurpose || null,
        completed_steps: totalSteps,
        total_steps: totalSteps,
        submitted_at: new Date().toISOString()
      };

      console.log('Claim data to be submitted:', claimData);

      // Verify required fields
      if (!claimData.user_id || !claimData.full_name || !claimData.phone || !claimData.email) {
        throw new Error(`Missing required fields: ${[
          !claimData.user_id && 'user_id',
          !claimData.full_name && 'full_name',
          !claimData.phone && 'phone',
          !claimData.email && 'email'
        ].filter(Boolean).join(', ')}`);
      }

      console.log('Attempting to create claim with Supabase...');
      const sessionData = await supabase.auth.getSession();
      console.log('Current user session:', sessionData);
      console.log('Session user ID:', sessionData.data.session?.user?.id);
      console.log('Claim user_id:', claimData.user_id);
      console.log('Do they match?', sessionData.data.session?.user?.id === claimData.user_id);

      try {
        const newClaim = await claimService.createClaim(claimData);
        console.log('Claim created successfully:', newClaim);
        setApplicationId(newClaim.id);
      } catch (claimError) {
        console.error('Detailed claim creation error:', claimError);
        console.error('Error name:', claimError?.name);
        console.error('Error message:', claimError?.message);
        console.error('Error code:', claimError?.code);
        throw claimError;
      }

      // Upload documents if any
      console.log('Uploading documents...', uploadedFiles.length);
      if (uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          try {
            const fileName = `${Date.now()}_${file.name}`;
            const filePath = `${userId}/${newClaim.id}/${fileName}`;

            // Upload file to Supabase storage
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from('documents')
              .upload(filePath, file, {
                cacheControl: '3600',
                upsert: false
              });

            if (uploadError) {
              console.error('Error uploading file:', uploadError);
              continue;
            }

            // Get public URL
            const { data: urlData } = supabase.storage
              .from('documents')
              .getPublicUrl(filePath);

            // Save document record to database
            await supabase.from('documents').insert({
              application_id: newClaim.id,
              user_id: userId,
              document_type: 'other',
              file_name: file.name,
              file_url: urlData.publicUrl,
              file_size: file.size,
              mime_type: file.type,
              uploaded_by: userId
            });
          } catch (docError) {
            console.error('Error uploading document:', docError);
          }
        }
      }

      if (user) {
        await applicationProgressService.clearProgress(user.id);
      }

      console.log('Application submitted successfully!');
      alert('Application submitted successfully! You will be redirected to your dashboard.');

      // Redirect based on user status
      if (user?.user_metadata?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }

    } catch (error) {
      console.error('Error submitting application:', error);
      let errorMessage = 'Unknown error occurred';

      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null && 'message' in error) {
        errorMessage = String(error.message);
      } else if (typeof error === 'object' && error !== null) {
        errorMessage = JSON.stringify(error);
      }

      console.error('Full error details:', error);
      console.error('Error type:', typeof error);

      alert(`Error submitting application: ${errorMessage}. Please check the console for more details.`);
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    const stepNumber = currentStep;
    
    // Personal Information Step (only if not logged in)
    if (stepNumber === 1 && !user) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <User className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Personal Information</h2>
            <p className="text-gray-600">Please provide your basic information</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth *</label>
              <input
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Create a password for your account"
                required
                minLength={6}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">State *</label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code *</label>
              <input
                type="text"
                name="zipCode"
                value={formData.zipCode}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>
        </div>
      );
    }

    // Accident Information Step
    if ((stepNumber === 1 && user) || (stepNumber === 2 && !user)) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <Calendar className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Claimant & Accident Information</h2>
            <p className="text-gray-600">Tell us about the claimant and their accident</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {user && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Claimant Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Full name of the claimant"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Claimant Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Phone number"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Claimant Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Email address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Accident Date *</label>
              <input
                type="date"
                name="accidentDate"
                value={formData.accidentDate}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Accident Type *</label>
              <select
                name="accidentType"
                value={formData.accidentType}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select accident type</option>
                <option value="auto_accident">Auto Accident</option>
                <option value="slip_and_fall">Slip and Fall</option>
                <option value="medical_malpractice">Medical Malpractice</option>
                <option value="workplace_injury">Workplace Injury</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Accident Location</label>
              <input
                type="text"
                name="accidentLocation"
                value={formData.accidentLocation}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Where did the accident occur?"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Accident Details *</label>
              <textarea
                name="accidentDetails"
                value={formData.accidentDetails}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Please describe what happened..."
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Injury Description *</label>
              <textarea
                name="injuryDescription"
                value={formData.injuryDescription}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Describe your injuries..."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Medical Treatment</label>
              <input
                type="text"
                name="medicalTreatment"
                value={formData.medicalTreatment}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Hospital, doctor, etc."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estimated Settlement</label>
              <input
                type="number"
                name="estimatedSettlement"
                value={formData.estimatedSettlement}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Expected settlement amount"
              />
            </div>
          </div>
        </div>
      );
    }

    // Legal Representation Step
    if ((stepNumber === 2 && user) || (stepNumber === 3 && !user)) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <Building className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Legal Representation</h2>
            <p className="text-gray-600">Information about your attorney</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attorney Name *</label>
              <input
                type="text"
                name="attorneyName"
                value={formData.attorneyName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Law Firm *</label>
              <input
                type="text"
                name="attorneyFirm"
                value={formData.attorneyFirm}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attorney Email</label>
              <input
                type="email"
                name="attorneyEmail"
                value={formData.attorneyEmail}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attorney Phone</label>
              <input
                type="tel"
                name="attorneyPhone"
                value={formData.attorneyPhone}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>
      );
    }

    // Funding Request Step
    if ((stepNumber === 3 && user) || (stepNumber === 4 && !user)) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <DollarSign className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Funding Request</h2>
            <p className="text-gray-600">How much funding do you need?</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Requested Amount *</label>
              <input
                type="number"
                name="requestedAmount"
                value={formData.requestedAmount}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Amount needed"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Funding Purpose *</label>
              <textarea
                name="fundingPurpose"
                value={formData.fundingPurpose}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="What will you use the funding for? (medical bills, living expenses, etc.)"
                required
              />
            </div>
          </div>
        </div>
      );
    }

    // Documents Step
    if ((stepNumber === 4 && user) || (stepNumber === 5 && !user)) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <Upload className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Supporting Documents</h2>
            <p className="text-gray-600">Upload any relevant documents (optional)</p>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <input
              type="file"
              id="document-upload"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={handleFileUpload}
              className="hidden"
            />
            <label
              htmlFor="document-upload"
              className="cursor-pointer flex flex-col items-center"
            >
              <Upload className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium text-gray-900 mb-2">Upload Documents</p>
              <p className="text-gray-600">Click to select files or drag and drop</p>
              <p className="text-sm text-gray-500 mt-2">PDF, DOC, DOCX, JPG, PNG (max 10MB each)</p>
            </label>
          </div>

          {uploadedFiles.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-gray-900">Uploaded Files</h3>
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center">
                    <FileText className="w-5 h-5 text-gray-400 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">{file.name}</p>
                      <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Review & Submit Step
    if ((stepNumber === 5 && user) || (stepNumber === 6 && !user)) {
      return (
        <div className="space-y-6">
          <div className="text-center mb-8">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900">Review & Submit</h2>
            <p className="text-gray-600">Please review your application before submitting</p>
          </div>

          <div className="bg-gray-50 p-6 rounded-lg space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-900">Personal Information</h3>
                <p className="text-gray-600">{formData.fullName || user?.user_metadata?.name}</p>
                <p className="text-gray-600">{formData.email || user?.email}</p>
                <p className="text-gray-600">{formData.phone || user?.user_metadata?.phone}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Accident Details</h3>
                <p className="text-gray-600">{formData.accidentType?.replace('_', ' ').toUpperCase()}</p>
                <p className="text-gray-600">{formData.accidentDate}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Legal Representation</h3>
                <p className="text-gray-600">{formData.attorneyName}</p>
                <p className="text-gray-600">{formData.attorneyFirm}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Funding Request</h3>
                <p className="text-gray-600">${parseFloat(formData.requestedAmount || '0').toLocaleString()}</p>
                <p className="text-gray-600">{uploadedFiles.length} documents uploaded</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-blue-800 text-sm">
              By submitting this application, you agree to our terms and conditions.
              {!user && ' An account will be created for you automatically.'}
              We will review your application and contact you within 24-48 hours.
            </p>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-8 h-8 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">ClaimCashNow</span>
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  {autoSaving ? (
                    <>
                      <Save className="w-4 h-4 animate-pulse text-blue-600" />
                      <span>Saving...</span>
                    </>
                  ) : lastSaved ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Saved {new Date(lastSaved).toLocaleTimeString()}</span>
                    </>
                  ) : null}
                </div>
              )}
              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-2 text-gray-700 hover:text-blue-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  step.current 
                    ? 'border-blue-600 bg-blue-600 text-white' 
                    : step.completed 
                    ? 'border-green-600 bg-green-600 text-white'
                    : 'border-gray-300 bg-white text-gray-500'
                }`}>
                  {step.completed ? (
                    <CheckCircle className="w-6 h-6" />
                  ) : (
                    <span className="text-sm font-medium">{step.id}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-1 mx-2 ${
                    step.completed ? 'bg-green-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="mt-4">
            <h1 className="text-xl font-semibold text-gray-900">
              Step {currentStep} of {totalSteps}: {steps.find(s => s.current)?.title}
            </h1>
            <p className="text-gray-600">{steps.find(s => s.current)?.description}</p>
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          {renderStepContent()}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </button>

            {currentStep === maxStep ? (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Submitting...' : 'Submit Application'}
                <CheckCircle className="w-4 h-4 ml-2" />
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};