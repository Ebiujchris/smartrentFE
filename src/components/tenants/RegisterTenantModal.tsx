"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, User, FileText, Key, Copy, CheckCircle } from "lucide-react";
import {
  tenantRegistrationService,
  RegisterTenantData,
} from "@/services/tenant-registration.service";
import { toast } from "sonner";

interface RegisterTenantModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: {
    id: string;
    unitNumber: string;
    rentAmount: number;
    propertyName: string;
  };
  onSuccess: () => void | Promise<void>;
}

export default function RegisterTenantModal({
  open,
  onOpenChange,
  unit,
  onSuccess,
}: RegisterTenantModalProps) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<RegisterTenantData>>({
    unitId: unit.id,
    rentAmount: unit.rentAmount,
    createAccount: true,
    deposit: unit.rentAmount, // Default deposit = 1 month rent
    upfrontMonths: 3,
    initialRentAmount: Number(unit.rentAmount) * 3,
    initialPaymentMethod: "CASH",
    initialPaidAt: new Date().toISOString().slice(0, 10),
    depositReceived: 0,
    depositPaymentMethod: "CASH",
  });
  const [successData, setSuccessData] = useState<{
    email: string;
    password?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFormData({
      unitId: unit.id,
      rentAmount: Number(unit.rentAmount),
      createAccount: true,
      deposit: Number(unit.rentAmount),
      upfrontMonths: 3,
      initialRentAmount: Number(unit.rentAmount) * 3,
      initialPaymentMethod: "CASH",
      initialPaidAt: new Date().toISOString().slice(0, 10),
      depositReceived: 0,
      depositPaymentMethod: "CASH",
    });
  }, [unit.id, unit.rentAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setIsLoading(true);
    try {
      let finalPassword = formData.password;
      if (formData.createAccount && !finalPassword) {
        finalPassword = tenantRegistrationService.generatePassword();
      }

      const submissionData = {
        ...formData,
        password: finalPassword,
      } as RegisterTenantData;

      await tenantRegistrationService.registerTenant(submissionData);

      toast.success("Tenant registered successfully!", {
        description: `${formData.fullName} has been registered to Unit ${unit.unitNumber}`,
      });

      setSuccessData({
        email: formData.email as string,
        password: finalPassword,
      });
      setStep(4); // Move to success step
      await onSuccess();
    } catch (error: any) {
      console.error("Failed to register tenant:", error);
      const apiMessage = error.response?.data?.message;
      const description = Array.isArray(apiMessage)
        ? apiMessage.join(", ")
        : apiMessage || "Please check the information and try again.";

      toast.error("Failed to register tenant", {
        description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 1 && step < 4) setStep(step - 1);
  };

  const copyCredentials = () => {
    if (!successData) return;
    const text = `Hello ${formData.fullName},\n\nYour tenant portal account has been created.\n\nPortal: ${window.location.origin}/login\nEmail: ${successData.email}\nPasscode: ${successData.password}\n\nPlease login to view your agreement and make payments.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Credentials copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setStep(1);
      setFormData({
        unitId: unit.id,
        rentAmount: unit.rentAmount,
        createAccount: true,
        deposit: unit.rentAmount,
        upfrontMonths: 3,
        initialRentAmount: Number(unit.rentAmount) * 3,
        initialPaymentMethod: "CASH",
        initialPaidAt: new Date().toISOString().slice(0, 10),
        depositReceived: 0,
        depositPaymentMethod: "CASH",
      });
      setSuccessData(null);
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {step === 4
              ? "Registration Successful!"
              : `Register Tenant - Unit ${unit.unitNumber}`}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            {step === 4
              ? "The tenant has been registered and an account has been created."
              : unit.propertyName}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        {step < 4 && (
          <div className="flex items-center justify-between mb-6">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step >= s
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {s}
                </div>
                {s < 3 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      step > s ? "bg-emerald-500" : "bg-slate-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Tenant Information */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <User className="h-5 w-5 text-emerald-500" />
                <h3 className="text-lg font-semibold">Tenant Information</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                    placeholder="John Doe"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="john@example.com"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+256 700 000000"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="nationalId">National ID / Passport</Label>
                  <Input
                    id="nationalId"
                    value={formData.nationalId || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, nationalId: e.target.value })
                    }
                    placeholder="CM12345678"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input
                    id="occupation"
                    value={formData.occupation || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, occupation: e.target.value })
                    }
                    placeholder="Software Engineer"
                    className="mt-1"
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input
                    id="emergencyContact"
                    value={formData.emergencyContact || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: e.target.value,
                      })
                    }
                    placeholder="Jane Doe - +256 700 111111"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Lease Details */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-emerald-500" />
                <h3 className="text-lg font-semibold">Agreement Details</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Agreement Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, startDate: e.target.value })
                    }
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="endDate">Agreement End Date *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, endDate: e.target.value })
                    }
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="rentAmount">Monthly Rent (UGX) *</Label>
                  <Input
                    id="rentAmount"
                    type="number"
                    value={formData.rentAmount || ""}
                    onChange={(e) => {
                      const rentAmount = Number(e.target.value);
                      setFormData({
                        ...formData,
                        rentAmount,
                        initialRentAmount: rentAmount * Number(formData.upfrontMonths || 0),
                      });
                    }}
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="deposit">Security Deposit (UGX) *</Label>
                  <Input
                    id="deposit"
                    type="number"
                    value={formData.deposit || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        deposit: parseFloat(e.target.value),
                      })
                    }
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="upfrontMonths">Rent Months Required Upfront *</Label>
                  <Input
                    id="upfrontMonths"
                    type="number"
                    min="1"
                    max="120"
                    value={formData.upfrontMonths || ""}
                    onChange={(e) => {
                      const upfrontMonths = Number(e.target.value);
                      setFormData({
                        ...formData,
                        upfrontMonths,
                        initialRentAmount: Number(formData.rentAmount || 0) * upfrontMonths,
                      });
                    }}
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="initialRentAmount">Initial Rent Received (UGX) *</Label>
                  <Input
                    id="initialRentAmount"
                    type="number"
                    min={Number(formData.rentAmount || 0) * Number(formData.upfrontMonths || 0)}
                    step="0.01"
                    value={formData.initialRentAmount || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, initialRentAmount: Number(e.target.value) })
                    }
                    required
                    className="mt-1"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Minimum UGX {(Number(formData.rentAmount || 0) * Number(formData.upfrontMonths || 0)).toLocaleString()} for the selected advance.
                  </p>
                </div>

                <div>
                  <Label htmlFor="initialPaymentMethod">Advance Rent Payment Method *</Label>
                  <select
                    id="initialPaymentMethod"
                    value={formData.initialPaymentMethod || "CASH"}
                    onChange={(e) =>
                      setFormData({ ...formData, initialPaymentMethod: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3"
                    required
                  >
                    <option value="CASH">Cash</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="MTN_MOBILE_MONEY">MTN Mobile Money</option>
                    <option value="AIRTEL_MONEY">Airtel Money</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="initialPaidAt">Advance Received Date *</Label>
                  <Input
                    id="initialPaidAt"
                    type="date"
                    value={formData.initialPaidAt || ""}
                    onChange={(e) => setFormData({ ...formData, initialPaidAt: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="depositReceived">Security Deposit Received (UGX)</Label>
                  <Input
                    id="depositReceived"
                    type="number"
                    min="0"
                    max={Number(formData.deposit || 0)}
                    step="0.01"
                    value={formData.depositReceived ?? 0}
                    onChange={(e) =>
                      setFormData({ ...formData, depositReceived: Number(e.target.value) })
                    }
                    className="mt-1"
                  />
                </div>

                {Number(formData.depositReceived || 0) > 0 && (
                  <div>
                    <Label htmlFor="depositPaymentMethod">Deposit Payment Method *</Label>
                    <select
                      id="depositPaymentMethod"
                      value={formData.depositPaymentMethod || "CASH"}
                      onChange={(e) =>
                        setFormData({ ...formData, depositPaymentMethod: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3"
                      required
                    >
                      <option value="CASH">Cash</option>
                      <option value="BANK_TRANSFER">Bank transfer</option>
                      <option value="MTN_MOBILE_MONEY">MTN Mobile Money</option>
                      <option value="AIRTEL_MONEY">Airtel Money</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                )}

                <div className="col-span-2">
                  <Label htmlFor="paymentDueDay">Payment Due Day (1-31)</Label>
                  <Input
                    id="paymentDueDay"
                    type="number"
                    min="1"
                    max="31"
                    value={formData.paymentDueDay || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentDueDay: parseInt(e.target.value),
                      })
                    }
                    placeholder="e.g., 1 for 1st of month"
                    className="mt-1"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Day of the month when rent is due
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Account Creation */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Key className="h-5 w-5 text-emerald-500" />
                <h3 className="text-lg font-semibold">Tenant Portal Access</h3>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-blue-900">
                  Create a portal account for the tenant to view payments,
                  submit maintenance requests, and manage their agreement online.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="createAccount"
                  checked={formData.createAccount}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      createAccount: checked as boolean,
                    })
                  }
                />
                <Label htmlFor="createAccount" className="cursor-pointer">
                  Create tenant portal account and send login credentials via
                  email
                </Label>
              </div>

              {formData.createAccount && (
                <div className="mt-4 space-y-3">
                  <div>
                    <Label htmlFor="password">Password (optional)</Label>
                    <Input
                      id="password"
                      type="text"
                      value={formData.password || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder="Leave blank to auto-generate"
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      If left blank, a secure password will be generated
                      automatically
                    </p>
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="bg-slate-50 rounded-lg p-4 mt-6 space-y-2">
                <h4 className="font-semibold text-slate-900 mb-3">
                  Registration Summary
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-slate-600">Tenant:</span>
                  <span className="font-medium">{formData.fullName}</span>

                  <span className="text-slate-600">Email:</span>
                  <span className="font-medium">{formData.email}</span>

                  <span className="text-slate-600">Unit:</span>
                  <span className="font-medium">{unit.unitNumber}</span>

                  <span className="text-slate-600">Monthly Rent:</span>
                  <span className="font-medium">
                    UGX {formData.rentAmount?.toLocaleString()}
                  </span>

                  <span className="text-slate-600">Advance Paid:</span>
                  <span className="font-medium">
                    {formData.upfrontMonths} months · UGX {Number(formData.initialRentAmount || 0).toLocaleString()}
                  </span>

                  <span className="text-slate-600">Security Deposit Received:</span>
                  <span className="font-medium">
                    UGX {Number(formData.depositReceived || 0).toLocaleString()} / UGX {Number(formData.deposit || 0).toLocaleString()}
                  </span>

                  <span className="text-slate-600">Agreement Period:</span>
                  <span className="font-medium">
                    {formData.startDate} to {formData.endDate}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Success Screen */}
          {step === 4 && successData && (
            <div className="py-6 space-y-6 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  Tenant Registered Successfully
                </h3>
                <p className="text-slate-600 max-w-md">
                  Sharing portal access is optional. The tenant does not need
                  to log in to use their tenancy; share these details only if
                  they want to access the tenant dashboard.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 w-full max-w-md text-left space-y-4">
                <div>
                  <Label className="text-slate-500 text-xs uppercase tracking-wider">
                    Portal Login Link
                  </Label>
                  <div className="font-medium text-slate-900 mt-1">
                    {typeof window !== "undefined"
                      ? `${window.location.origin}/login`
                      : "/login"}
                  </div>
                </div>
                <div>
                  <Label className="text-slate-500 text-xs uppercase tracking-wider">
                    Email / Username
                  </Label>
                  <div className="font-medium text-slate-900 mt-1">
                    {successData.email}
                  </div>
                </div>
                {successData.password && (
                  <div>
                    <Label className="text-slate-500 text-xs uppercase tracking-wider">
                      Generated Passcode
                    </Label>
                    <div className="font-mono text-lg font-bold text-slate-900 mt-1 tracking-wider bg-white border border-slate-200 rounded p-2 text-center">
                      {successData.password}
                    </div>
                  </div>
                )}
              </div>

              <Button
                type="button"
                onClick={copyCredentials}
                className="w-full max-w-md gap-2"
                variant={copied ? "outline" : "default"}
              >
                {copied ? (
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied to Clipboard!" : "Copy Details to Share"}
              </Button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            {step > 1 && step < 4 && (
              <Button
                type="button"
                onClick={handleBack}
                variant="outline"
                className="flex-1"
                disabled={isLoading}
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              onClick={handleClose}
              variant="outline"
              className={step === 4 ? "w-full" : "flex-1"}
              disabled={isLoading}
            >
              {step === 4 ? "Close" : "Cancel"}
            </Button>
            {step < 4 && (
              <Button
                type="submit"
                className="flex-1 bg-emerald-500 hover:bg-emerald-600"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : step < 3 ? (
                  "Next"
                ) : (
                  "Register Tenant"
                )}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
