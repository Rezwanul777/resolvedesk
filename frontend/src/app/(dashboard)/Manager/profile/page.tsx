
"use client";

import { Save, Camera, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import ManagerPageHeader from "@/components/manager/shared/ManagerPageHeader";

export default function ManagerProfilePage() {
  return (
    <div className="space-y-7">
      <ManagerPageHeader
        title="My Profile"
        description="Manage your personal information and account details."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center p-7 text-center">
            <Avatar className="size-24 border-4 border-blue-50">
              <AvatarFallback className="bg-blue-950 text-2xl font-bold text-white">
                MA
              </AvatarFallback>
            </Avatar>
            <h2 className="mt-4 text-lg font-extrabold text-slate-950">
              Manager Account
            </h2>
            <p className="mt-1 text-sm text-slate-500">Workspace Manager</p>
            <Button variant="outline" size="sm" className="mt-5">
              <Camera className="mr-2 size-4" /> Change Photo
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <UserRound size={19} /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input defaultValue="Manager Account" />
              </div>
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input defaultValue="manager@example.com" type="email" />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input placeholder="Enter phone number" />
              </div>
              <div className="space-y-2">
                <Label>Job Title</Label>
                <Input defaultValue="Support Manager" />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <Button className="bg-blue-950 hover:bg-blue-900">
                <Save className="mr-2 size-4" /> Save Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
