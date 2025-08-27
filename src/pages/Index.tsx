import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Wrench,
  FileText,
  Calculator,
  Users,
  TrendingUp,
  CheckCircle,
  ArrowRight,
  Star,
  Building,
  Clock,
  Briefcase,
  Menu,
  MessageCircle,
  Shield,
  Hammer,
  DraftingCompass,
  DollarSign,
  UserCheck,
  Mail,
  Linkedin,
  Twitter,
  Facebook,
  ChevronDown,
  Play,
  Award,
  Globe,
  Zap,
  BarChart3,
  Cloud,
  Code,
  Database,
  Server,
  Smartphone,
  Headphones,
  Lightbulb,
  Target,
  BarChart,
  Settings,
  Calendar,
  Phone,
  MapPin,
  ArrowRightCircle,
  Check,
  ChevronRight,
  Eye,
  PieChart,
  FileStack,
  ClipboardCheck,
  Plus,
  Minus,
  HardDrive,
  Download,
  CheckSquare,
  ArrowRightIcon,
  Quote,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  X
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AccordionItem, AccordionTrigger, AccordionContent, Accordion } from '@/components/ui/accordion';
import { Sheet, SheetContent, SheetHeader, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from '@/contexts/AuthContext';
import { motion, useAnimation, AnimatePresence } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export interface Tier {
  id: number;
  name: string;
  price: number;
  period: string;
  features: string[];
  popular: boolean;
}

// Updated Professional Color Palette
const colors = {
  bluePrimary: '#2563EB',    // Vibrant professional blue
  blueDark: '#1E40AF',       // Dark blue for accents
  greenPrimary: '#10B981',   // Professional green
  greenDark: '#047857',      // Dark green for hover states
  white: '#FFFFFF',
  black: '#111827',          // Deep black for text
  grayLight: '#F3F4F6',      // Light gray for backgrounds
};

// Pricing Card Component
const PricingCard = ({ plan, isFeatured = false }) => (
  <motion.div
    initial={{ opacity: 0, y: 50 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: 0.2 }}
    whileHover={{ y: -10, transition: { duration: 0.3 } }}
    className={`
      bg-white rounded-3xl p-8 shadow-lg border border-gray-200 transition-all duration-300
      hover:shadow-xl hover:scale-[1.02] hover:border-blue-200
      ${isFeatured ? 'ring-2 ring-green-500 shadow-xl relative' : ''}
    `}
  >
    {isFeatured && (
      <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-md">
        Most Popular
      </span>
    )}
    <h3 className="text-3xl font-extrabold mb-3 text-center text-gray-900">{plan.name}</h3>
    <p className="text-4xl font-extrabold mb-6 text-center text-blue-600">{plan.price}</p>
    <ul className="mb-8 space-y-4">
      {plan.features.map((feature, i) => (
        <li key={i} className="flex items-center gap-3 text-base group text-gray-700">
          <span className="text-xl transition-colors duration-300 group-hover:text-green-500">
            {feature.icon}
          </span>
          <span className="transition-colors duration-300 group-hover:text-blue-600">
            {feature.text}
          </span>
        </li>
      ))}
    </ul>
    <button className={`
      w-full py-3.5 rounded-xl font-semibold text-white transition-all duration-300 flex items-center justify-center
      group overflow-hidden relative
      ${isFeatured 
        ? 'bg-gradient-to-r from-green-500 to-green-600' 
        : 'bg-gradient-to-r from-blue-600 to-blue-700'}
    `}>
      <span className="relative z-10 flex items-center">
        {plan.buttonText}
      </span>
      <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
    </button>
  </motion.div>
);

// Payment Method Component
const PaymentMethod = ({ method }) => (
  <motion.div 
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5 }}
    className="bg-white border border-gray-200 p-7 rounded-2xl text-center shadow-sm 
                 transition-all duration-300 hover:shadow-md hover:border-blue-200 hover:translate-y-[-4px]"
  >
    <div className="text-4xl mb-4 transition-colors duration-300 group-hover:text-green-500 text-blue-600">
      {method.icon}
    </div>
    <h4 className="font-bold text-xl mb-2 text-gray-900">{method.name}</h4>
    <p className="text-sm text-gray-600 transition-colors duration-300 group-hover:text-blue-600">
      {method.description}
    </p>
  </motion.div>
);

// Feature Card Component
const FeatureCard = ({ feature, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: index * 0.1 }}
    whileHover={{ y: -8, transition: { duration: 0.3 } }}
    className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-blue-200"
  >
    <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center mb-6 text-blue-600">
      {feature.icon}
    </div>
    <h3 className="text-2xl font-bold mb-4 text-gray-900">{feature.title}</h3>
    <p className="text-gray-600 leading-relaxed">{feature.description}</p>
    <div className="mt-6 pt-6 border-t border-gray-200">
      <div className="flex items-center text-blue-600 font-medium">
        <span>Learn more</span>
        <ChevronRight className="w-5 h-5 ml-1 transition-transform duration-300 group-hover:translate-x-1" />
      </div>
    </div>
  </motion.div>
);

// Testimonials Component
const TestimonialsSection = () => {
  // State for managing active testimonial, autoplay, and form visibility
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Ref for the form modal to detect clicks outside
  const formRef = useRef(null);
  // Form state for new testimonial submission
  const [formData, setFormData] = useState({
    quote: '',
    name: '',
    title: '',
    company: '',
    rating: 5,
    results: [
      { value: '', label: 'Improvement' },
      { value: '', label: 'Benefit' }
    ]
  });
  // Testimonial data, loaded from localStorage or using defaults
  const [testimonials, setTestimonials] = useState(() => {
    try {
      const savedTestimonials = localStorage.getItem('testimonials');
      return savedTestimonials ? JSON.parse(savedTestimonials) : [
        {
          quote: "JTech AI reduced our estimation time by 70% and improved accuracy by 40%. The AI-powered insights have transformed how we approach project budgeting.",
          name: "Michael Johnson",
          title: "Senior Estimator",
          company: "ConstructCo Ltd",
          rating: 5,
          results: [
            { value: "70%", label: "Time Reduction" },
            { value: "40%", label: "Accuracy Improvement" }
          ]
        },
        {
          quote: "The AI-powered insights have transformed how we approach project budgeting. We're now able to bid on more projects with confidence in our cost projections.",
          name: "Sarah Williams",
          title: "Project Director",
          company: "UrbanBuild Group",
          rating: 5,
          results: [
            { value: "35%", label: "More Projects" },
            { value: "25%", label: "Team Productivity" }
          ]
        },
        {
          quote: "An essential tool for any modern construction firm. The ROI was immediate, and our team has embraced the platform wholeheartedly for all our estimation needs.",
          name: "David Chen",
          title: "CTO",
          company: "Skyline Developments",
          rating: 4,
          results: [
            { value: "90%", label: "ROI in 3 months" },
            { value: "100%", label: "Team Adoption" }
          ]
        },
        {
          quote: "We've cut our estimation errors to near zero and significantly improved our profit margins. The automated reporting features alone have saved us hundreds of hours.",
          name: "Amanda Rodriguez",
          title: "Operations Manager",
          company: "Tower Construction Group",
          rating: 5,
          results: [
            { value: "99%", label: "Accuracy Rate" },
            { value: "18%", label: "Profit Increase" }
          ]
        }
      ];
    } catch (error) {
      console.error("Failed to load testimonials from localStorage:", error);
      return []; // Return an empty array or default list if loading fails
    }
  });
  // Effect to save testimonials to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('testimonials', JSON.stringify(testimonials));
    } catch (error) {
      console.error("Failed to save testimonials to localStorage:", error);
    }
  }, [testimonials]);
  // List of example companies for the "Trusted by" section
  const companies = [
    "ConstructCo Ltd",
    "UrbanBuild Group",
    "Skyline Developments",
    "Tower Construction",
    "Prime Builders",
    "Metro Engineering",
    "InfraTech Solutions",
    "Global Constructors"
  ];
  // Handler to navigate to the next testimonial
  const nextTestimonial = () => {
    setActiveIndex((prev) => (prev === testimonials.length - 1 ? 0 : prev + 1));
  };
  // Handler to navigate to the previous testimonial
  const prevTestimonial = () => {
    setActiveIndex((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1));
  };
  // Auto-play functionality for the carousel
  useEffect(() => {
    let interval;
    if (autoPlay) {
      interval = setInterval(() => {
        nextTestimonial();
      }, 5000); // Change testimonial every 5 seconds
    }
    return () => clearInterval(interval); // Clear interval on component unmount or if autoPlay changes
  }, [autoPlay, activeIndex, testimonials.length]); // Depend on testimonials.length for correct loop behavior
  // Get the current testimonial based on activeIndex
  const currentTestimonial = testimonials[activeIndex];
  // Handler for general form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };
  // Handler for changes in the "Key Results" dynamic fields
  const handleResultChange = (index, field, value) => {
    const updatedResults = [...formData.results];
    updatedResults[index][field] = value;
    setFormData({ ...formData, results: updatedResults });
  };
  // Handler for adding a new result field to the form
  const addResultField = () => {
    setFormData({
      ...formData,
      results: [...formData.results, { value: '', label: '' }]
    });
  };
  // Handler for removing a result field from the form
  const removeResultField = (index) => {
    setFormData({
      ...formData,
      results: formData.results.filter((_, i) => i !== index)
    });
  };
  // Handler for form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    // Create a new testimonial object from form data
    const newTestimonial = {
      ...formData,
      // Ensure results are clean (remove empty ones if needed, though current form design suggests they're always filled)
      results: formData.results.filter(result => result.value || result.label)
    };
    // Add the new testimonial to the existing list
    setTestimonials((prevTestimonials) => [...prevTestimonials, newTestimonial]);
    // Reset form and show submission confirmation
    setFormData({
      quote: '',
      name: '',
      title: '',
      company: '',
      rating: 5,
      results: [
        { value: '', label: 'Improvement' },
        { value: '', label: 'Benefit' }
      ]
    });
    setSubmitted(true);
    // Hide form and reset submitted state after a delay
    setTimeout(() => {
      setShowForm(false);
      setSubmitted(false);
      // Automatically show the newly added testimonial
      setActiveIndex(testimonials.length); // testimonials.length will be the index of the new item
    }, 2000);
  };
  // Effect to close the form modal when clicking outside of it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (formRef.current && !formRef.current.contains(event.target)) {
        setShowForm(false);
      }
    };
    if (showForm) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showForm]);
  return (
    <section id="testimonials" className="relative py-24 bg-white overflow-hidden">
      {/* Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              ref={formRef}
              className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto transform transition-all duration-300 ease-in-out"
            >
              <div className="p-6 md:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">Share Your Experience</h3>
                  <button
                    onClick={() => setShowForm(false)}
                    className="text-gray-500 hover:text-gray-700 transition-colors"
                    aria-label="Close form"
                  >
                    <X className="text-xl" />
                  </button>
                </div>
                {submitted ? (
                  <div className="text-center py-10">
                    <div className="text-green-500 text-6xl mb-4 animate-bounce">✓</div>
                    <h4 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h4>
                    <p className="text-gray-600 text-lg">Your testimonial has been submitted successfully and will appear shortly.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                      <label htmlFor="quote" className="block text-gray-700 font-medium mb-2">Your Quote*</label>
                      <textarea
                        id="quote"
                        name="quote"
                        value={formData.quote}
                        onChange={handleInputChange}
                        required
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        rows="4"
                        placeholder="Share your experience with our product and how it helped you..."
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-gray-700 font-medium mb-2">Your Name*</label>
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          required
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="John Doe"
                        />
                      </div>
                      <div>
                        <label htmlFor="title" className="block text-gray-700 font-medium mb-2">Your Title*</label>
                        <input
                          type="text"
                          id="title"
                          name="title"
                          value={formData.title}
                          onChange={handleInputChange}
                          required
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="Senior Estimator"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="company" className="block text-gray-700 font-medium mb-2">Company*</label>
                      <input
                        type="text"
                        id="company"
                        name="company"
                        value={formData.company}
                        onChange={handleInputChange}
                        required
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        placeholder="Your Company"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-2">Rating*</label>
                      <div className="flex space-x-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFormData({ ...formData, rating: star })}
                            className="focus:outline-none transition-transform transform hover:scale-110"
                            aria-label={`Rate ${star} stars`}
                          >
                            <Star
                              className={`text-3xl ${star <= formData.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-3">Key Results (Optional)</label>
                      <div className="space-y-4">
                        {formData.results.map((result, index) => (
                          <div key={index} className="flex flex-col md:flex-row gap-2">
                            <input
                              type="text"
                              value={result.value}
                              onChange={(e) => handleResultChange(index, 'value', e.target.value)}
                              className="w-full md:w-1/3 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                              placeholder="e.g. 40%"
                            />
                            <input
                              type="text"
                              value={result.label}
                              onChange={(e) => handleResultChange(index, 'label', e.target.value)}
                              className="w-full md:w-2/3 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                              placeholder="Result description (e.g., Time Reduction)"
                            />
                            {formData.results.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeResultField(index)}
                                className="flex-shrink-0 p-3 text-red-500 hover:text-red-700 transition-colors rounded-lg border border-gray-300 md:border-none"
                                aria-label="Remove result field"
                              >
                                <X />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addResultField}
                          className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors inline-flex items-center text-sm font-medium"
                        >
                          <Plus className="mr-2" /> Add Another Result
                        </button>
                      </div>
                    </div>
                    <div className="pt-4">
                      <button
                        type="submit"
                        className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-blue-800 text-white font-bold rounded-xl shadow-lg hover:from-blue-700 hover:to-blue-900 transition-all duration-300 transform hover:scale-105"
                      >
                        Submit Testimonial
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Existing decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-blue-50 to-transparent z-0"></div>
      <div className="absolute top-20 right-10 w-64 h-64 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute bottom-40 left-10 w-80 h-80 bg-purple-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      <div className="absolute inset-0 opacity-5 z-0">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1605106702734-205df224ecce?q=80&w=1935&auto=format&fit=crop')] bg-cover bg-center grayscale opacity-75"></div>
      </div>
      <div className="container mx-auto px-4 max-w-7xl relative z-10">
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.5 }}
            className="inline-flex items-center bg-gradient-to-r from-blue-600 to-blue-800 px-5 py-2 rounded-full mb-6 shadow-md"
          >
            <span className="text-white font-medium tracking-wide text-sm">
              <span className="mr-2">★</span> Client Testimonials
            </span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            viewport={{ once: true, amount: 0.5 }}
            className="text-4xl md:text-5xl font-bold mb-6 leading-tight"
          >
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-blue-800">
              Trusted by Industry Leaders
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true, amount: 0.5 }}
            className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto"
          >
            Hear from industry professionals who have transformed their estimation process with our solution.
          </motion.p>
        </div>
        <div className="max-w-5xl mx-auto relative mb-20">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={prevTestimonial}
            className="absolute top-1/2 -left-4 md:-left-12 transform -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center text-gray-600 hover:text-blue-600 transition-all border border-gray-200"
            aria-label="Previous testimonial"
            disabled={testimonials.length <= 1}
          >
            <ChevronLeft />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={nextTestimonial}
            className="absolute top-1/2 -right-4 md:-right-12 transform -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center text-gray-600 hover:text-blue-600 transition-all border border-gray-200"
            aria-label="Next testimonial"
            disabled={testimonials.length <= 1}
          >
            <ChevronRightIcon />
          </motion.button>
          <div className="relative h-auto overflow-hidden">
            {testimonials.length > 0 ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.5 }}
                  className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-3">
                    <div className="lg:col-span-2 p-8 md:p-10">
                      <div className="text-blue-600 text-5xl mb-6">
                        <Quote className="opacity-70" />
                      </div>
                      <p className="text-xl text-gray-800 mb-8 leading-relaxed italic">
                        "{currentTestimonial.quote}"
                      </p>
                      <div className="flex flex-col md:flex-row md:items-center justify-between">
                        <div className="flex items-center mb-4 md:mb-0">
                          <div className="bg-gradient-to-br from-blue-600 to-blue-800 w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                            {currentTestimonial.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <h4 className="font-bold text-lg text-gray-900">{currentTestimonial.name}</h4>
                            <p className="text-gray-600 text-sm">{currentTestimonial.title}, {currentTestimonial.company}</p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`text-xl ${i < currentTestimonial.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-white p-8 md:p-10 border-l-0 lg:border-l border-t-0 lg:border-t-0 border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900 mb-6">Key Achievements</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {currentTestimonial.results.map((result, index) => (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 + 0.3 }}
                            className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col items-center justify-center text-center"
                          >
                            <div className="text-3xl font-extrabold text-blue-700 mb-1">{result.value}</div>
                            <div className="text-sm text-gray-600">{result.label}</div>
                          </motion.div>
                        ))}
                      </div>
                      <div className="mt-6 pt-5 border-t border-gray-200">
                        <div className="text-sm text-gray-600 mb-2">Project Type:</div>
                        <div className="inline-flex px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          Commercial Tower
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="text-center py-20 text-gray-500 text-xl">
                No testimonials to display yet. Be the first to share your experience!
              </div>
            )}
          </div>
          {testimonials.length > 1 && (
            <div className="flex justify-center mt-8 space-x-2">
              {testimonials.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => setActiveIndex(index)}
                  whileHover={{ scale: 1.2 }}
                  className={`w-3 h-3 rounded-full transition-colors ${
                    index === activeIndex ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>
        <div className="mt-16 pt-16 border-t border-gray-200">
          <motion.h3
            className="text-center text-xl font-semibold text-gray-700 mb-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.5 }}
          >
            Trusted by industry leaders worldwide
          </motion.h3>
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, staggerChildren: 0.1 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            {companies.map((company, index) => (
              <motion.div
                key={index}
                className="bg-white rounded-xl p-5 flex items-center justify-center h-24 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300"
                whileHover={{ y: -5, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)" }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 + 0.2 }}
              >
                <div className="flex items-center">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-800 w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold mr-3 flex-shrink-0">
                    <Building className="text-lg" />
                  </div>
                  <span className="text-gray-700 font-medium text-center">{company}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const Index = () => {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const [openFaqItems, setOpenFaqItems] = useState<number[]>([]);
  const menuItems = ['Features', 'Solutions', 'Benefits', 'Pricing', 'Testimonials', 'FAQ', 'Contact'];
  const pricingPlans = [
    {
      name: "Free",
      price: "KES 0",
      features: [
        { text: "Up to 3 projects", icon: <Users className="w-5 h-5" /> },
        { text: "Basic AI Sketch Recognition", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "Manual Quantity Takeoff", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "100MB Cloud Storage", icon: <HardDrive className="w-5 h-5" /> },
        { text: "Basic Report Generation", icon: <Download className="w-5 h-5" /> },
        { text: "Community Support", icon: <Wrench className="w-5 h-5" /> },
      ],
      buttonText: "Get Started",
    },
    {
      name: "Basic",
      price: "KES 5,000",
      features: [
        { text: "Up to 10 projects", icon: <Users className="w-5 h-5" /> },
        { text: "AI Sketch Recognition", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "Automated Quantity Takeoff", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "1GB Cloud Storage", icon: <HardDrive className="w-5 h-5" /> },
        { text: "Standard Report Generation", icon: <Download className="w-5 h-5" /> },
        { text: "Email Support", icon: <Wrench className="w-5 h-5" /> },
      ],
      buttonText: "Get Started",
    },
    {
      name: "Professional",
      price: "KES 7,500",
      features: [
        { text: "Unlimited Projects", icon: <Users className="w-5 h-5" /> },
        { text: "Advanced AI Sketch Recognition", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "Automated Quantity Takeoff", icon: <CheckSquare className="w-5 h-5" /> },
        { text: "5GB Cloud Storage", icon: <HardDrive className="w-5 h-5" /> },
        { text: "Advanced Report Generation", icon: <Download className="w-5 h-5" /> },
        { text: "Priority Email & Chat Support", icon: <Wrench className="w-5 h-5" /> },
      ],
      buttonText: "Get Started",
    }
  ];
  const paymentMethods = [
    {
      name: "Credit/Debit Card",
      icon: <DollarSign className="w-10 h-10" />,
      description: "Secure payments via Visa, Mastercard, and American Express.",
    },
    {
      name: "M-Pesa",
      icon: <Smartphone className="w-10 h-10" />,
      description: "Convenient mobile payments for Kenyan users.",
    },
    {
      name: "Bank Transfer",
      icon: <Briefcase className="w-10 h-10" />,
      description: "Direct bank transfers for enterprise payments.",
    },
    {
      name: "PayPal",
      icon: <DollarSign className="w-10 h-10" />,
      description: "International payments processed securely.",
    },
  ];
  // Step details for the Learn More modals
  const stepDetails = [
    {
      title: "Upload Plans",
      description: "Easily upload your construction plans in various formats including PDF, CAD files, and images. Our system automatically processes and analyzes your documents to extract all necessary information for accurate estimation.",
      features: [
        "Support for multiple file formats",
        "Automatic dimension extraction",
        "Material recognition technology",
        "Cloud-based storage for easy access"
      ]
    },
    {
      title: "Generate Estimate",
      description: "Our advanced AI algorithms analyze your plans and generate precise cost estimates based on current market rates, material costs, and labor requirements specific to the Kenyan construction industry.",
      features: [
        "Real-time material pricing",
        "Labor cost calculations",
        "Equipment rental estimates",
        "Customizable markup options"
      ]
    },
    {
      title: "Review & Customize",
      description: "Fine-tune your estimates with our intuitive editing tools. Add notes, adjust quantities, modify materials, and create professional-looking proposals that impress your clients.",
      features: [
        "Interactive editing interface",
        "Multiple pricing tiers",
        "Client-specific customization",
        "Professional template options"
      ]
    },
    {
      title: "Share with Clients",
      description: "Easily share your professional quotes with clients through multiple channels. Track when clients view your estimates and receive notifications for follow-up actions.",
      features: [
        "Direct email integration",
        "Downloadable PDF reports",
        "Client portal access",
        "Real-time notification system"
      ]
    }
  ];
  
  // Video reference for starting from the middle
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Set video to start from the middle
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      const setStartTime = () => {
        if (video.duration) {
          video.currentTime = video.duration / 2;
        }
      };
      
      if (video.readyState > 0) {
        setStartTime();
      } else {
        video.addEventListener('loadedmetadata', setStartTime);
      }
      
      return () => {
        video.removeEventListener('loadedmetadata', setStartTime);
      };
    }
  }, []);
  
  // Animation for feature carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);
  
  // Refactor: Use a single hook for all sections with unique keys
  const sections = {
    hero: useInView({ triggerOnce: true, threshold: 0.2 }),
    features: useInView({ triggerOnce: true, threshold: 0.1 }),
    solutions: useInView({ triggerOnce: true, threshold: 0.1 }),
    benefits: useInView({ triggerOnce: true, threshold: 0.1 }),
    pricing: useInView({ triggerOnce: true, threshold: 0.2 }),
    faq: useInView({ triggerOnce: true, threshold: 0.1 }),
    cta: useInView({ triggerOnce: true, threshold: 0.3 }),
  };
  
  // Animation definitions
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };
  
  const staggerVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };
  
  const fadeIn = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.8 }
    }
  };
  
  const slideIn = {
    hidden: { opacity: 0, x: -100 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  // Hero background images
  const heroImages = ['/page.jpg', '/page1.jpg', '/page2.jpg', '/page3.jpg'];
  const [currentHeroImage, setCurrentHeroImage] = useState(0);

  // How It Works images - fixed the name from fouth.jpg to fourth.jpg
  const howItWorksImages = ['/first.jpg', '/second.jpg', '/third.jpg', '/fouth.jpg'];

  useEffect(() => {
    const heroInterval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroImages.length);
    }, 10000); // Change every 10 seconds

    return () => clearInterval(heroInterval);
  }, []);

  useEffect(() => {
    const fetchTiers = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('tiers').select('*').order('id');
      if (error) {
        console.error('Error fetching tiers:', error);
      } else {
        setTiers(data || []);
      }
      setLoading(false);
    };
    fetchTiers();
  }, []);

  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 80,
        behavior: 'smooth'
      });
      if (open) setOpen(false);
    }
  };

  const handleStartTrial = () => {
    navigate('/auth?mode=signup');
  };

  const handleScheduleDemo = () => {
    // Redirect to video.mp4
    window.location.href = '/video.mp4';
  };

  const toggleFaq = (index: number) => {
    if (openFaqItems.includes(index)) {
      setOpenFaqItems(openFaqItems.filter(item => item !== index));
    } else {
      setOpenFaqItems([...openFaqItems, index]);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-800 font-sans antialiased overflow-hidden">
      {/* Navigation - RIB Candy Style */}
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className={`fixed w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-white shadow-lg py-2' : 'bg-transparent py-4'}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <motion.div 
              className="flex items-center cursor-pointer"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <div className="flex-shrink-0 flex items-center">
                <div className="p-2 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 shadow-md">
                  <Wrench className="w-6 h-6 text-white" />
                </div>
                <span className="ml-2 text-xl font-bold text-gray-900">Constructly</span>
              </div>
            </motion.div>
            <div className="hidden md:flex items-center space-x-8">
              {menuItems.map((item) => (
                <motion.button
                  key={item}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => scrollToSection(item.toLowerCase().replace(/\s/g, ''))}
                  className={`text-sm font-medium transition-colors ${isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white hover:text-blue-200'}`}
                >
                  {item}
                </motion.button>
              ))}
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={() => navigate("/auth?mode=signin")}
                  variant="ghost"
                  size="sm"
                  className={isScrolled ? "text-gray-600" : "text-white"}
                >
                  Sign In
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={() => navigate("/auth?mode=signup")}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-md hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md"
                >
                  Get Started
                </Button>
              </motion.div>
              <ThemeToggle />
            </div>
            <div className="md:hidden flex items-center space-x-2">
              <ThemeToggle />
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className={isScrolled ? "text-gray-600" : "text-white"}>
                    <Menu className="w-5 h-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-64 bg-white">
                  <SheetHeader>
                    <span className="text-xl font-semibold text-gray-900">Constructly</span>
                  </SheetHeader>
                  <div className="flex flex-col mt-6 space-y-3">
                    {menuItems.map((item) => (
                      <Button
                        key={item}
                        variant="ghost"
                        className="justify-start text-gray-800 hover:bg-gray-100"
                        onClick={() => scrollToSection(item.toLowerCase().replace(/\s/g, ''))}
                      >
                        {item}
                      </Button>
                    ))}
                    <Separator className="my-2" />
                    <Button
                      variant="ghost"
                      className="justify-start text-gray-800 hover:bg-gray-100"
                      onClick={() => navigate("/auth?mode=signin")}
                    >
                      Sign In
                    </Button>
                    <Button
                      className="justify-start bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700"
                      onClick={() => navigate("/auth?mode=signup")}
                    >
                      Get Started
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </motion.nav>

      <main>
        {/* Hero Section - Redesigned with reduced height and improved layout */}
        <motion.section
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="relative pt-28 pb-16 text-center min-h-[80vh] flex items-center"
        >
          <div className="absolute inset-0 z-0">
            <div className="w-full h-full relative">
              <img 
                src={heroImages[currentHeroImage]} 
                alt="Construction background" 
                className="w-full h-full object-cover transition-opacity duration-1000"
              />
              <div className="absolute inset-0 bg-black/60"></div>
            </div>
          </div>
          <div className="relative z-10 max-w-4xl mx-auto px-4 w-full">
            <motion.div variants={itemVariants}>
              <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm px-4 py-2 mb-6">
                <Zap className="w-4 h-4 mr-1 inline" /> The Future of Construction Management
              </Badge>
            </motion.div>
            <motion.h1 
              variants={itemVariants}
              className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white"
            >
              Effortless Estimates,
              <br />
              <span className="bg-gradient-to-r from-blue-300 to-indigo-300 bg-clip-text text-transparent">
                Perfectly Professional.
              </span>
            </motion.h1>
            <motion.p 
              variants={itemVariants}
              className="text-xl text-blue-100 max-w-2xl mx-auto mb-10"
            >
              Streamline your construction business with professional quote generation, project management, and client communication tools — built for contractors in Kenya.
            </motion.p>
            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={handleStartTrial}
                  size="lg"
                  className="bg-white text-blue-600 px-8 py-4 rounded-md text-lg font-semibold hover:bg-gray-100 transition-all shadow-lg"
                >
                  Start Free Trial
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={handleScheduleDemo}
                  size="lg"
                  variant="outline"
                  className="bg-transparent text-white border-2 border-white hover:bg-white hover:text-blue-600 transition-all"
                >
                  Schedule a Demo
                </Button>
              </motion.div>
            </motion.div>
            <motion.p 
              variants={itemVariants}
              className="mt-6 text-blue-200 text-sm"
            >
              14-day free trial • No credit card required
            </motion.p>
            <motion.div 
              variants={itemVariants}
              className="mt-10 flex justify-center"
            >
              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Button variant="ghost" className="text-white" onClick={() => scrollToSection('features')}>
                  <ChevronDown className="w-6 h-6" />
                </Button>
              </motion.div>
            </motion.div>
          </div>
        </motion.section>

        {/* Logo Bar - RIB Candy Style */}
        <motion.section 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
          className="py-12 bg-gray-50"
        >
          <div className="max-w-7xl mx-auto px-4">
            <motion.p variants={itemVariants} className="text-center text-gray-500 text-sm mb-8">
              Trusted by leading construction companies worldwide
            </motion.p>
            <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-70">
              {[1, 2, 3, 4, 5].map((i) => (
                <motion.div
                  key={i}
                  variants={itemVariants}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="h-12 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg shadow-sm"
                ></motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Features Section - Redesigned with improved layout */}
        <section id="features" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Powerful Features for Construction Professionals
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Everything you need to streamline your construction business in one platform
              </motion.p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
              {[
                {
                  icon: <FileText className="w-10 h-10" />,
                  title: 'Professional Quoting',
                  description: 'Create detailed, accurate quotes with material costs, labor estimates, and timelines in minutes.'
                },
                {
                  icon: <Calculator className="w-10 h-10" />,
                  title: 'Smart Cost Estimation',
                  description: 'Access a built-in calculator with current market rates for materials and labor in Kenya.'
                },
                {
                  icon: <Users className="w-10 h-10" />,
                  title: 'Client Management',
                  description: 'Centralize all client information, project history, and communication in one place.'
                },
                {
                  icon: <TrendingUp className="w-10 h-10" />,
                  title: 'Performance Analytics',
                  description: 'Track key metrics like revenue, project success rates, and business growth over time.'
                },
                {
                  icon: <Building className="w-10 h-10" />,
                  title: 'Project Portfolio',
                  description: 'Manage projects for residential, commercial, and infrastructure construction.'
                },
                {
                  icon: <Clock className="w-10 h-10" />,
                  title: 'Time Tracking',
                  description: 'Monitor project timelines, assign tasks, and ensure every delivery is on schedule.'
                }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -8, transition: { duration: 0.3 } }}
                  className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-blue-200 w-full"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center mb-6 text-blue-600">
                    {feature.icon}
                  </div>
                  <h3 className="text-2xl font-bold mb-4 text-gray-900">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex items-center text-blue-600 font-medium group cursor-pointer">
                      <span>Learn more</span>
                      <ChevronRight className="w-5 h-5 ml-1 transition-transform duration-300 group-hover:translate-x-1" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Solutions Section - RIB Candy Style */}
        <section id="solutions" className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Tailored Solutions for Your Business
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Designed specifically for the Kenyan construction industry
              </motion.p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center w-full">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={slideIn}
                className="space-y-8"
              >
                {[
                  {
                    icon: <ClipboardCheck className="w-8 h-8 text-blue-600" />,
                    title: 'Estimate & Bid Management',
                    description: 'Create accurate estimates quickly with our pre-built templates and cost databases specific to Kenyan market rates.'
                  },
                  {
                    icon: <BarChart className="w-8 h-8 text-blue-600" />,
                    title: 'Project Cost Control',
                    description: 'Track expenses in real-time and compare against budgets to maintain profitability on all your projects.'
                  },
                  {
                    icon: <Calendar className="w-8 h-8 text-blue-600" />,
                    title: 'Schedule Management',
                    description: 'Plan and visualize project timelines with interactive Gantt charts and milestone tracking.'
                  },
                  {
                    icon: <Settings className="w-8 h-8 text-blue-600" />,
                    title: 'Resource Allocation',
                    description: 'Optimize manpower and equipment usage across multiple projects with our resource planning tools.'
                  }
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    variants={itemVariants}
                    whileHover={{ x: 10 }}
                    className="flex items-start"
                  >
                    <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mr-4">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-2 text-gray-900">{item.title}</h3>
                      <p className="text-gray-600">{item.description}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeIn}
                className="relative"
              >
                <div className="rounded-2xl overflow-hidden shadow-xl border-4 border-white">
                  <img src="/page3.jpg" alt="Construction project management dashboard" className="w-full h-auto" />
                </div>
                <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                    <span className="text-sm font-medium text-gray-700">Project Status: On Track</span>
                  </div>
                </div>
                <div className="absolute -top-6 -right-6 bg-blue-600 text-white p-4 rounded-xl shadow-lg">
                  <div className="text-center">
                    <div className="text-2xl font-bold">98%</div>
                    <div className="text-xs">Client Satisfaction</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Benefits Section - Redesigned with improved layout */}
        <section id="benefits" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Why Construction Professionals Choose Us
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Experience the difference with our construction-focused platform
              </motion.p>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center w-full">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={containerVariants}
                className="space-y-6"
              >
                {[
                  {
                    icon: <TrendingUp className="w-6 h-6" />,
                    title: 'Increase Profit Margins',
                    description: 'Reduce estimation errors and identify cost-saving opportunities to maximize profitability on every project.'
                  },
                  {
                    icon: <Clock className="w-6 h-6" />,
                    title: 'Save Time',
                    description: 'Cut estimation time by up to 70% with our automated tools and pre-built templates designed for efficiency.'
                  },
                  {
                    icon: <Shield className="w-6 h-6" />,
                    title: 'Reduce Risk',
                    description: 'Make data-driven decisions with accurate cost databases and historical project analytics to minimize errors.'
                  },
                  {
                    icon: <UserCheck className="w-6 h-6" />,
                    title: 'Win More Bids',
                    description: 'Create professional, detailed proposals that impress clients and set you apart from competitors.'
                  },
                  {
                    icon: <Globe className="w-6 h-6" />,
                    title: 'Anywhere Access',
                    description: 'Manage your projects from office or site with our cloud-based platform and mobile apps for on-the-go access.'
                  },
                  {
                    icon: <Headphones className="w-6 h-6" />,
                    title: 'Dedicated Support',
                    description: 'Get construction-specific support from our team of industry experts when you need it most.'
                  }
                ].map((benefit, index) => (
                  <motion.div
                    key={index}
                    variants={itemVariants}
                    className="flex items-start p-4 rounded-xl bg-gray-50 hover:bg-blue-50 transition-all duration-300 w-full"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center mr-4 text-white">
                      {benefit.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-1 text-gray-900">{benefit.title}</h3>
                      <p className="text-gray-600 text-sm">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
              
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeIn}
                className="relative"
              >
                <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-white">
                  <video 
                    ref={videoRef}
                    autoPlay 
                    muted 
                    loop 
                    playsInline
                    className="w-full h-auto"
                  >
                    <source src="/video.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                </div>
                <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg border border-gray-200">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                    <span className="text-sm font-medium text-gray-700">70% Time Saved</span>
                  </div>
                </div>
                <div className="absolute -top-6 -right-6 bg-blue-600 text-white p-4 rounded-xl shadow-lg">
                  <div className="text-center">
                    <div className="text-2xl font-bold">95%</div>
                    <div className="text-xs">Accuracy Rate</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* How It Works Section - Enhanced with professional image display and animations */}
        <section id="howitworks" className="py-20 bg-gray-50">
          <div className="max-w-6xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                How Constructly Works
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Simple steps to streamline your construction business processes
              </motion.p>
            </motion.div>

            <div className="space-y-32 w-full">
              {[
                { 
                  step: '1', 
                  title: 'Upload Plans', 
                  description: 'Upload your construction plans or input project details', 
                  icon: <Cloud className="w-8 h-8" />, 
                  direction: 'left'
                },
                { 
                  step: '2', 
                  title: 'Generate Estimate', 
                  description: 'Our system creates accurate cost estimates', 
                  icon: <Calculator className="w-8 h-8" />, 
                  direction: 'right'
                },
                { 
                  step: '3', 
                  title: 'Review & Customize', 
                  description: 'Fine-tune your estimates and proposals', 
                  icon: <FileText className="w-8 h-8" />, 
                  direction: 'left'
                },
                { 
                  step: '4', 
                  title: 'Share with Clients', 
                  description: 'Send professional quotes to your clients', 
                  icon: <UserCheck className="w-8 h-8" />, 
                  direction: 'right'
                }
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-100px" }}
                  variants={containerVariants}
                  className={`flex flex-col ${item.direction === 'right' ? 'md:flex-row-reverse' : 'md:flex-row'} gap-12 items-center w-full`}
                >
                  <motion.div 
                    variants={itemVariants}
                    className="flex-1"
                  >
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-indigo-600/20 rounded-2xl blur-lg group-hover:blur-xl transition-all duration-500"></div>
                      <img 
                        src={howItWorksImages[index]} 
                        alt={item.title} 
                        className="relative rounded-2xl shadow-2xl border-4 border-white w-full h-auto transform transition-all duration-500 group-hover:scale-[1.02] group-hover:shadow-3xl"
                      />
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>
                  </motion.div>
                  
                  <motion.div 
                    variants={itemVariants}
                    className="flex-1"
                  >
                    <div className="flex items-center mb-6">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xl font-bold mr-6 shadow-lg">
                        {item.step}
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900">{item.title}</h3>
                    </div>
                    <p className="text-gray-600 text-lg mb-8 leading-relaxed">{item.description}</p>
                    
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="bg-white text-blue-600 border-blue-300 hover:bg-blue-50 hover:text-blue-700 font-medium text-base px-6 py-3 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg"
                        >
                          Learn more
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl bg-white rounded-2xl">
                        <DialogHeader>
                          <DialogTitle className="text-3xl font-bold text-gray-900 mb-4">{stepDetails[index].title}</DialogTitle>
                          <DialogDescription className="text-lg text-gray-700 leading-relaxed">
                            {stepDetails[index].description}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="mt-8">
                          <h4 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                            <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                            Key Features
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {stepDetails[index].features.map((feature, i) => (
                              <div key={i} className="flex items-start p-4 bg-gray-50 rounded-xl hover:bg-blue-50 transition-colors duration-300">
                                <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{feature}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </motion.div>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
              className="mt-20 flex justify-center"
            >
              <Button className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg text-lg font-semibold transform hover:scale-105">
                <Play className="w-6 h-6" /> Watch Demo Video
              </Button>
            </motion.div>
          </div>
        </section>

        {/* Updated Pricing Section */}
        <section id="pricing" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-5xl font-extrabold mb-5 leading-tight text-gray-900">
                Choose Your Perfect Plan
              </motion.h2>
              <motion.p variants={itemVariants} className="text-xl max-w-2xl mx-auto text-gray-600">
                Unlock powerful features designed to elevate your business. Select the plan that aligns with your scale and needs.
              </motion.p>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-10 mb-28 items-start w-full">
              {pricingPlans.map((plan, i) => (
                <PricingCard key={i} plan={plan} isFeatured={plan.name === "Professional"} />
              ))}
            </div>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-14"
            >
              <motion.h3 variants={itemVariants} className="text-4xl font-extrabold mb-5 text-gray-900">
                Flexible Payment Options
              </motion.h3>
              <motion.p variants={itemVariants} className="text-lg max-w-xl mx-auto text-gray-600">
                We provide a variety of secure and convenient ways to pay, ensuring a smooth transaction experience.
              </motion.p>
            </motion.div>
            <div className="grid md:grid-cols-4 gap-8 w-full">
              {paymentMethods.map((method, i) => (
                <PaymentMethod key={i} method={method} />
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section - RIB Candy Style */}
        <section id="testimonials" className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-16"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                What Our Customers Say
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Hear from construction professionals who use Constructly to streamline their business
              </motion.p>
            </motion.div>
            <TestimonialsSection />
          </div>
        </section>

        {/* FAQ Section - Enhanced with side-by-side layout */}
        <section id="faq" className="py-16 bg-gradient-to-br from-gray-50 to-blue-50">
          <div className="max-w-6xl mx-auto px-4 w-full">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="text-center mb-12"
            >
              <motion.h2 variants={itemVariants} className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
                Frequently Asked Questions
              </motion.h2>
              <motion.p variants={itemVariants} className="text-lg text-gray-600 max-w-2xl mx-auto">
                Find answers to common questions about Constructly
              </motion.p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              {[
                { 
                  q: 'What is Constructly and who is it for?', 
                  a: 'Constructly is a comprehensive construction management platform designed for contractors, quantity surveyors, and construction businesses of all sizes. It helps streamline quoting, project management, and client communication processes.' 
                },
                { 
                  q: 'How does Constructly help with cost estimation?', 
                  a: 'Our platform includes a built-in cost database with current market rates for materials and labor, automated calculation tools, and customizable templates to create accurate estimates quickly.' 
                },
                { 
                  q: 'Can I use Constructly on mobile devices?', 
                  a: 'Yes, Constructly is fully responsive and works on all devices. We also have dedicated mobile apps for iOS and Android for on-site access.' 
                },
                { 
                  q: 'How secure is my data with Constructly?', 
                  a: 'We take security seriously. All data is encrypted, regularly backed up, and stored on secure servers. We also offer role-based access control to protect sensitive information.' 
                },
                { 
                  q: 'What kind of training and support do you offer?', 
                  a: 'We provide comprehensive onboarding, video tutorials, documentation, and email support. Our premium plans include dedicated account management and priority support.' 
                },
                { 
                  q: 'Can I integrate Constructly with other software?', 
                  a: 'Yes, we offer API access and integrations with popular accounting software, project management tools, and CRM systems.' 
                },
                { 
                  q: 'How often do you update the software?', 
                  a: 'We release new features and improvements every month based on customer feedback and industry trends.' 
                },
                { 
                  q: 'What happens to my data if I cancel my subscription?', 
                  a: 'You can export all your data at any time. After cancellation, your data will be stored for 30 days before being permanently deleted.' 
                }
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={itemVariants}
                  className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden w-full"
                >
                  <motion.button
                    onClick={() => toggleFaq(index)}
                    className="flex justify-between items-center w-full text-left p-6 focus:outline-none"
                    whileHover={{ backgroundColor: "rgba(59, 130, 246, 0.05)" }}
                  >
                    <span className="text-lg font-semibold text-gray-900">{item.q}</span>
                    <motion.div
                      animate={{ rotate: openFaqItems.includes(index) ? 180 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="w-6 h-6 text-blue-600 flex-shrink-0"
                    >
                      <ChevronDown />
                    </motion.div>
                  </motion.button>
                  <AnimatePresence>
                    {openFaqItems.includes(index) && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-6">
                          <div className="w-12 h-1 bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full mb-4"></div>
                          <p className="text-gray-600 leading-relaxed">{item.a}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeIn}
              className="mt-12 text-center"
            >
              <p className="text-gray-600 mb-6">Still have questions? Our team is here to help.</p>
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-xl text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all">
                <MessageCircle className="w-5 h-5 mr-2" /> Contact Support
              </Button>
            </motion.div>
          </div>
        </section>

        {/* CTA Section - RIB Candy Style */}
        <section className="py-20 bg-gradient-to-r from-blue-900 to-indigo-900">
          <div className="max-w-4xl mx-auto text-center px-4 w-full">
            <motion.h2
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeIn}
              className="text-3xl md:text-4xl font-bold mb-6 text-white"
            >
              Ready to Transform Your Construction Business?
            </motion.h2>
            <motion.p
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeIn}
              className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto"
            >
              Start your free trial today and experience the difference.
            </motion.p>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={containerVariants}
              className="flex flex-col sm:flex-row justify-center gap-4"
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={handleStartTrial}
                  size="lg"
                  className="bg-white text-blue-600 px-8 py-4 font-semibold hover:bg-gray-100 transition-all shadow-lg rounded-xl text-lg"
                >
                  Start Free Trial
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={handleScheduleDemo}
                  size="lg"
                  variant="outline"
                  className="bg-transparent text-white border-2 border-white hover:bg-white hover:text-blue-600 transition-all rounded-xl text-lg"
                >
                  Schedule a Demo
                </Button>
              </motion.div>
            </motion.div>
            <motion.p
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeIn}
              className="mt-6 text-blue-200 text-sm"
            >
              No credit card required • 14-day free trial • Cancel anytime
            </motion.p>
          </div>
        </section>

        {/* Footer - RIB Candy Style */}
        <footer id="contact" className="py-16 bg-gray-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
              <div>
                <div className="flex items-center mb-4">
                  <div className="p-2 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600">
                    <Wrench className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xl font-bold ml-3">Constructly</span>
                </div>
                <p className="text-gray-400 mb-6 text-sm">
                  Empowering construction professionals with modern, efficient tools.
                </p>
                <div className="flex gap-4">
                  <a href="#" className="text-gray-400 hover:text-white transition"><Linkedin className="w-5 h-5" /></a>
                  <a href="#" className="text-gray-400 hover:text-white transition"><Twitter className="w-5 h-5" /></a>
                  <a href="#" className="text-gray-400 hover:text-white transition"><Facebook className="w-5 h-5" /></a>
                </div>
              </div>
              <div>
                <h3 className="font-bold mb-4 text-lg">Product</h3>
                <ul className="space-y-3 text-gray-400 text-sm">
                  <li><a href="#features" className="hover:text-white transition block">Features</a></li>
                  <li><a href="#pricing" className="hover:text-white transition block">Pricing</a></li>
                  <li><a href="#testimonials" className="hover:text-white transition block">Testimonials</a></li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold mb-4 text-lg">Company</h3>
                <ul className="space-y-3 text-gray-400 text-sm">
                  <li><a href="#" className="hover:text-white transition block">About Us</a></li>
                  <li><a href="#" className="hover:text-white transition block">Careers</a></li>
                  <li><a href="#" className="hover:text-white transition block">Blog</a></li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold mb-4 text-lg">Contact</h3>
                <ul className="space-y-3 text-gray-400 text-sm">
                  <li className="flex items-start">
                    <MessageCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
                    <a href="mailto:support@constructly.africa" className="hover:text-white transition block">support@constructly.africa</a>
                  </li>
                  <li className="flex items-start">
                    <Phone className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
                    <span className="hover:text-white transition block">+254 700 123 456</span>
                  </li>
                  <li className="flex items-start">
                    <MapPin className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
                    <span className="hover:text-white transition block">Nairobi, Kenya</span>
                  </li>
                </ul>
              </div>
            </div>
            <Separator className="my-8 bg-gray-700" />
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <span className="text-sm text-gray-500">
                © {new Date().getFullYear()} Constructly. All rights reserved.
              </span>
              <div className="flex gap-4">
                <a href="#" className="text-gray-500 hover:text-white text-sm">Privacy Policy</a>
                <a href="#" className="text-gray-500 hover:text-white text-sm">Terms of Service</a>
                <a href="#" className="text-gray-500 hover:text-white text-sm">Cookie Policy</a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;