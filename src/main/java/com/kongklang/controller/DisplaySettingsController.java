package com.kongklang.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class DisplaySettingsController {
    @GetMapping("/settings/display")
    public String displaySettings() {
        return "display-settings";
    }
}
