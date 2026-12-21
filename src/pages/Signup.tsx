import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CountryCodeSelect } from "@/components/CountryCodeSelect";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { normalizePhoneDigits, phoneToSyntheticEmail } from "@/utils/phoneAuth";
import { createContactSignupSchema } from "@/utils/signupValidation";
import logo from "@/assets/tabedaar-logo.png";

const countryCodes = [
  { code: "+92", country: "Pakistan", flag: "🇵🇰", minLength: 10, maxLength: 10, placeholder: "3001234567" },
  { code: "+1", country: "USA/Canada", flag: "🇺🇸", minLength: 10, maxLength: 10, placeholder: "2025551234" },
  { code: "+44", country: "UK", flag: "🇬🇧", minLength: 10, maxLength: 11, placeholder: "7911123456" },
  { code: "+971", country: "UAE", flag: "🇦🇪", minLength: 9, maxLength: 9, placeholder: "501234567" },
  { code: "+966", country: "Saudi Arabia", flag: "🇸🇦", minLength: 9, maxLength: 9, placeholder: "512345678" },
  { code: "+61", country: "Australia", flag: "🇦🇺", minLength: 9, maxLength: 9, placeholder: "412345678" },
  { code: "+49", country: "Germany", flag: "🇩🇪", minLength: 10, maxLength: 11, placeholder: "15123456789" },
  { code: "+33", country: "France", flag: "🇫🇷", minLength: 9, maxLength: 9, placeholder: "612345678" },
  { code: "+39", country: "Italy", flag: "🇮🇹", minLength: 9, maxLength: 10, placeholder: "3123456789" },
  { code: "+86", country: "China", flag: "🇨🇳", minLength: 11, maxLength: 11, placeholder: "13812345678" },
  { code: "+91", country: "India", flag: "🇮🇳", minLength: 10, maxLength: 10, placeholder: "9876543210" },
  { code: "+81", country: "Japan", flag: "🇯🇵", minLength: 10, maxLength: 11, placeholder: "9012345678" },
  { code: "+82", country: "South Korea", flag: "🇰🇷", minLength: 9, maxLength: 10, placeholder: "1012345678" },
  { code: "+60", country: "Malaysia", flag: "🇲🇾", minLength: 9, maxLength: 10, placeholder: "123456789" },
  { code: "+65", country: "Singapore", flag: "🇸🇬", minLength: 8, maxLength: 8, placeholder: "81234567" },
  { code: "+974", country: "Qatar", flag: "🇶🇦", minLength: 8, maxLength: 8, placeholder: "33123456" },
  { code: "+973", country: "Bahrain", flag: "🇧🇭", minLength: 8, maxLength: 8, placeholder: "36001234" },
  { code: "+968", country: "Oman", flag: "🇴🇲", minLength: 8, maxLength: 8, placeholder: "92123456" },
  { code: "+965", country: "Kuwait", flag: "🇰🇼", minLength: 8, maxLength: 8, placeholder: "50012345" },
];

const getPhoneValidation = (countryCode: string) => {
  const country = countryCodes.find(c => c.code === countryCode);
  if (!country) return { minLength: 8, maxLength: 11 };
  return { minLength: country.minLength, maxLength: country.maxLength };
};

const createSignupSchema = (countryCode: string) => {
  const { minLength, maxLength } = getPhoneValidation(countryCode);
  const country = countryCodes.find(c => c.code === countryCode);
  const countryName = country?.country || "selected country";
  
  return createContactSignupSchema(minLength, maxLength, countryName);
};

const Signup = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+92");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRuleError, setPasswordRuleError] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPasswordRuleError(false);

    const fullPhoneNumber = `${countryCode}${phone.replace(/^0+/, '')}`;
    const signupSchema = createSignupSchema(countryCode);

    try {
      const validatedData = signupSchema.parse({
        fullName,
        phone: phone.replace(/^0+/, ''),
        email: email.trim(),
        password,
      });

      const realEmail = validatedData.email?.toLowerCase() || "";
      const normalizedPhone = validatedData.phone ? `+${normalizePhoneDigits(fullPhoneNumber)}` : "";
      // Prefer a real auth email when supplied; preserve phone-only aliases.
      const accountEmail = realEmail || phoneToSyntheticEmail(fullPhoneNumber);

      // Server-side uniqueness pre-check so the customer gets a clear
      // message before account creation is attempted.
      const { data: availability } = await supabase.rpc("check_signup_contact", {
        p_phone: normalizedPhone || null,
        p_email: realEmail || null,
      });
      const taken = availability as { phone_taken?: boolean; email_taken?: boolean } | null;
      if (taken?.phone_taken) {
        toast({
          title: "Account exists",
          description: "This mobile number is already registered. Please login instead.",
          variant: "destructive",
        });
        return;
      }
      if (taken?.email_taken) {
        toast({
          title: "Account exists",
          description: "This email address is already registered. Please login instead.",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: accountEmail,
        password: validatedData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            full_name: validatedData.fullName,
            phone: normalizedPhone,
            email: realEmail || undefined,
          },
        },
      });

      if (error) {
        if (error.message.includes("already registered")) {
          toast({
            title: "Account exists",
            description: "This mobile number is already registered. Please login instead.",
            variant: "destructive",
          });
        } else if (error.message.includes("Database error saving new user")) {
          toast({
            title: "Account exists",
            description: "This mobile number or email is already registered. Please login instead.",
            variant: "destructive",
          });
        } else if (/weak|easy to guess|pwned|at least \d+ characters/i.test(error.message)) {
          setPasswordRuleError(true);
          toast({
            title: "Choose a stronger password",
            description: "This password is too common or too short. Use at least 6 characters and avoid common passwords like \"123456\" or \"password123\" - try a mix of unrelated words and numbers.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        }
      } else if (data.session) {
        // The signup trigger assigns the default customer role server-side.
        toast({
          title: "Success!",
          description: "Account created successfully! Redirecting...",
        });
        setTimeout(() => navigate("/place-order"), 1500);
      } else if (data.user) {
        toast({ title: "Check your email", description: "Confirm your email address using the link we sent, then log in." });
        navigate("/login");
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        if (error.errors[0].path[0] === "password") setPasswordRuleError(true);
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row tap-highlight-none">
      {/* Left Side - Gradient (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary to-accent items-center justify-center p-12">
        <div className="text-primary-foreground text-center space-y-6">
          <div className="inline-block bg-white rounded-2xl p-4"><img src={logo} alt="Tabedaar.com" className="h-16 xl:h-20 w-auto object-contain" /></div>
          <h1 className="text-5xl font-bold">Create your Tabedaar account</h1>
          <p className="text-xl opacity-90">
            Start ordering from Pakistan's best stores, restaurants, and shops
          </p>
        </div>
      </div>

      {/* Mobile header with logo */}
      <div className="lg:hidden bg-white safe-area-top border-b border-border">
        <div className="flex items-center justify-center py-3 sm:py-4">
          <Link to="/">
            <img src={logo} alt="Tabedaar.com" className="h-10 sm:h-12 md:h-14 w-auto max-w-[60vw] object-contain" />
          </Link>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-start lg:items-center justify-center px-4 py-8 lg:p-8 bg-muted/30 native-scroll">
        <Card className="w-full max-w-md mobile-card lg:rounded-2xl lg:shadow-lg">
          <CardHeader className="px-5 pt-6 pb-2">
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>Sign up to start ordering with Tabedaar.com</CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-6">
            <form onSubmit={handleSignup} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="mobile-label">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="mobile-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="mobile-label">Mobile Number</Label>
                <div className="flex gap-2">
                  <CountryCodeSelect
                    value={countryCode}
                    onValueChange={setCountryCode}
                    countryCodes={countryCodes}
                  />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder={countryCodes.find(c => c.code === countryCode)?.placeholder || "Phone number"}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="mobile-input flex-1"
                    maxLength={countryCodes.find(c => c.code === countryCode)?.maxLength || 11}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="mobile-label">
                  Email <span className="text-muted-foreground font-normal">(optional with mobile)</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mobile-input"
                  autoComplete="email"
                />
                <p className="text-xs text-muted-foreground">
                  Add an email to receive order updates and password-reset support.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="mobile-label">Password</Label>
                <PasswordInput
                  id="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="mobile-input"
                  aria-describedby="password-hint"
                />
                <p id="password-hint" className={`text-xs ${passwordRuleError ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                  Use at least 6 characters and avoid common passwords such as "123456" or "password123". Try a mix of unrelated words and numbers.
                </p>
              </div>

              <Button type="submit" className="w-full mobile-button btn-cta" disabled={loading} loading={loading}>
                {loading ? "Creating Account..." : "Sign Up"}
              </Button>

              <p className="text-sm text-center text-muted-foreground pt-2">
                Already have an account?{" "}
                <Link to="/login" className="text-primary font-semibold hover:underline">
                  Login here
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Signup;
