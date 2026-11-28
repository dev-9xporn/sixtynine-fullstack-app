"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Mail,
  MessageSquare,
  Send,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  HelpCircle,
  FileText,
  AlertCircle,
} from "lucide-react";
import { SITE_CONFIG } from "@/constants/siteConfig";
import { submitInquiryAction } from "@/actions/inquiry.action";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "general",
    message: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const result = await submitInquiryAction({
      fullName: formData.name,
      email: formData.email,
      category: formData.subject,
      message: formData.message,
    });

    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.message);
      return;
    }

    setIsSubmitted(true);
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:py-10">
      {/* Page Header */}
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">Contact Us</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Contact & Support
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
          Have questions, feedback, copyright concerns, or technical issues?
          Reach out to our team, and we will process your request as quickly as
          possible.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Contact Info & Quick Links */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" /> Direct Contact Info
            </h2>
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs">
                  General Support Email:
                </span>
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="text-foreground font-semibold hover:text-primary transition-colors text-sm underline underline-offset-2"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
              </div>
              <div className="space-y-1 pt-3 border-t border-border">
                <span className="text-muted-foreground block text-xs">
                  DMCA & Legal Inquiries:
                </span>
                <a
                  href={`mailto:${SITE_CONFIG.privacyEmail}`}
                  className="text-foreground font-semibold hover:text-primary transition-colors text-sm underline underline-offset-2"
                >
                  {SITE_CONFIG.privacyEmail}
                </a>
              </div>
            </div>
          </div>

          {/* Quick Legal Links Box */}
          <div className="p-6 rounded-2xl bg-muted/40 border border-border space-y-3 text-xs sm:text-sm">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-primary" /> Looking for
              something specific?
            </h3>
            <p className="text-muted-foreground text-xs">
              To expedite your request, please check our relevant legal &
              compliance documentation:
            </p>
            <ul className="space-y-2.5 pt-1 font-medium text-xs">
              <li>
                <Link
                  href="/dmca"
                  className="text-foreground hover:text-primary flex items-center gap-2 transition-colors"
                >
                  <ShieldAlert className="w-4 h-4 text-primary shrink-0" />
                  <span>Submit DMCA Takedown Notice</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/abuse"
                  className="text-foreground hover:text-primary flex items-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-primary shrink-0" />
                  <span>Report Illegal or Non-Consensual Abuse</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/18-usc-2257"
                  className="text-foreground hover:text-primary flex items-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-primary shrink-0" />
                  <span>18 U.S.C. 2257 Recordkeeping Statement</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Side: Interactive Form */}
        <div className="lg:col-span-7">
          <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-sm">
            {isSubmitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">
                  Message Sent Successfully!
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Thank you for reaching out. We have received your inquiry and
                  our support team will respond to your email shortly (typically
                  within 24-48 hours).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsSubmitted(false);
                    setFormData({
                      name: "",
                      email: "",
                      subject: "general",
                      message: "",
                    });
                  }}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:opacity-90 transition-opacity"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <h2 className="text-base font-bold text-foreground">
                    Send Us a Message
                  </h2>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Name Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="name"
                    className="text-xs font-semibold text-foreground block"
                  >
                    Your Full Name <span className="text-primary">*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  />
                </div>

                {/* Email Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="text-xs font-semibold text-foreground block"
                  >
                    Email Address <span className="text-primary">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  />
                </div>

                {/* Subject Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="subject"
                    className="text-xs font-semibold text-foreground block"
                  >
                    Inquiry Category <span className="text-primary">*</span>
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  >
                    <option value="general">General Support / Inquiry</option>
                    <option value="dmca">DMCA Copyright Takedown</option>
                    <option value="abuse">
                      Report Abuse / Illegal Content
                    </option>
                    <option value="technical">
                      Technical Issue / Bug Report
                    </option>
                    <option value="advertising">
                      Advertising / Business Partnership
                    </option>
                  </select>
                </div>

                {/* Message Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="message"
                    className="text-xs font-semibold text-foreground block"
                  >
                    Your Message / URLs <span className="text-primary">*</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={5}
                    placeholder="Please include details, exact page URLs, or specific concerns..."
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all resize-none"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
                >
                  {isSubmitting ? (
                    <span>Sending Message...</span>
                  ) : (
                    <>
                      <span>Submit Inquiry</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
