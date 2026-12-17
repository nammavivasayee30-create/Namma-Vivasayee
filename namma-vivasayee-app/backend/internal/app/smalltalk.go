package app

import (
	"regexp"
	"strings"
	"unicode"
)

// Greetings get a fixed greeting back without calling the model (works even when ANTHROPIC_API_KEY is not set).
// Same word list and replies as frontend/src/assistant/smalltalk.js.
var greetWords = []string{
	"hi", "hii", "hiii", "hello", "helo", "hey", "hai", "hlo", "yo", "good morning", "good afternoon", "good evening", "good night",
	"gm", "namaste", "namaskar", "namaskara", "namaskaram", "vanakkam", "vanakam", "thanks", "thank you", "thank u", "thx", "bye", "goodbye", "ok bye",
	"வணக்கம்", "ஹாய்", "ஹலோ", "காலை வணக்கம்", "மாலை வணக்கம்", "நன்றி",
	"नमस्ते", "नमस्कार", "हैलो", "हेलो", "धन्यवाद", "शुभ प्रभात",
	"ನಮಸ್ಕಾರ", "ನಮಸ್ತೆ", "ಹಲೋ", "ಧನ್ಯವಾದ", "ಶುಭೋದಯ",
	"നമസ്കാരം", "ഹലോ", "നന്ദി", "സുപ്രഭാതം",
	"how are you", "how r u", "how are u", "what's up", "whats up", "sup",
}

var (
	thanksRe   = regexp.MustCompile(`^(thanks|thank you|thank u|thx|நன்றி|धन्यवाद|ಧನ್ಯವಾದ|നന്ദി)`)
	byeRe      = regexp.MustCompile(`^(bye|goodbye|ok bye)`)
	questionRe = regexp.MustCompile(`how (do|to|can|much|many)|what is|price|crop`)
)

func normChat(s string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(s) {
		switch {
		case unicode.IsLetter(r) || unicode.IsMark(r) || unicode.IsDigit(r) || r == '\'':
			b.WriteRune(r)
		default:
			b.WriteRune(' ')
		}
	}
	return strings.Join(strings.Fields(b.String()), " ")
}

func isGreeting(text string) bool {
	t := normChat(text)
	if t == "" || len(strings.Fields(t)) > 5 {
		return false
	}
	rest := strings.TrimPrefix(strings.TrimPrefix(t, "how are you"), "how are u")
	if questionRe.MatchString(rest) {
		return false
	}
	for _, g := range greetWords {
		if t == g || strings.HasPrefix(t, g+" ") {
			return true
		}
	}
	return false
}

var greetReplies = map[string][3]string{ // hi, thanks, bye
	"en": {"Vanakkam%s! 🙏 I'm doing well, thank you. How can I help with your farming today? You can ask about crops, soil, pests, weather, schemes, market prices or Book My Slot.",
		"You're welcome%s! 🙏 Ask me anytime about your farm.", "Goodbye%s! 🙏 Wishing you a good harvest."},
	"ta": {"வணக்கம்%s! 🙏 நலமாக இருக்கிறேன், நன்றி. இன்று உங்கள் விவசாயத்திற்கு எப்படி உதவலாம்? பயிர், மண், பூச்சி, வானிலை, திட்டங்கள், சந்தை விலை அல்லது Book My Slot பற்றிக் கேளுங்கள்.",
		"மகிழ்ச்சி%s! 🙏 உங்கள் விவசாயம் பற்றி எப்போது வேண்டுமானாலும் கேளுங்கள்.", "சென்று வாருங்கள்%s! 🙏 நல்ல விளைச்சல் கிடைக்க வாழ்த்துகள்."},
	"hi": {"नमस्ते%s! 🙏 मैं ठीक हूँ, धन्यवाद। आज खेती में मैं आपकी कैसे मदद करूँ? फसल, मिट्टी, कीट, मौसम, योजनाएँ, मंडी भाव या Book My Slot के बारे में पूछें।",
		"आपका स्वागत है%s! 🙏 खेती के बारे में कभी भी पूछें।", "अलविदा%s! 🙏 अच्छी फसल की शुभकामनाएँ।"},
	"kn": {"ನಮಸ್ಕಾರ%s! 🙏 ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ, ಧನ್ಯವಾದ. ಇಂದು ನಿಮ್ಮ ಕೃಷಿಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ? ಬೆಳೆ, ಮಣ್ಣು, ಕೀಟ, ಹವಾಮಾನ, ಯೋಜನೆಗಳು, ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಅಥವಾ Book My Slot ಬಗ್ಗೆ ಕೇಳಿ.",
		"ಸ್ವಾಗತ%s! 🙏 ನಿಮ್ಮ ಕೃಷಿಯ ಬಗ್ಗೆ ಯಾವಾಗ ಬೇಕಾದರೂ ಕೇಳಿ.", "ಹೋಗಿ ಬನ್ನಿ%s! 🙏 ಉತ್ತಮ ಫಸಲಿಗೆ ಶುಭಾಶಯಗಳು."},
	"ml": {"നമസ്കാരം%s! 🙏 എനിക്ക് സുഖമാണ്, നന്ദി. ഇന്ന് നിങ്ങളുടെ കൃഷിക്ക് എങ്ങനെ സഹായിക്കാം? വിള, മണ്ണ്, കീടം, കാലാവസ്ഥ, പദ്ധതികൾ, വിപണി വില അല്ലെങ്കിൽ Book My Slot എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
		"സ്വാഗതം%s! 🙏 നിങ്ങളുടെ കൃഷിയെക്കുറിച്ച് എപ്പോൾ വേണമെങ്കിലും ചോദിക്കൂ.", "വീണ്ടും കാണാം%s! 🙏 നല്ല വിളവ് ആശംസിക്കുന്നു."},
}

func greetingReply(text, lang, name string) string {
	r, found := greetReplies[lang]
	if !found {
		r = greetReplies["en"]
	}
	n := ""
	if f := strings.Fields(name); len(f) > 0 {
		n = " " + f[0]
	}
	t := normChat(text)
	i := 0
	if thanksRe.MatchString(t) {
		i = 1
	} else if byeRe.MatchString(t) {
		i = 2
	}
	return strings.Replace(r[i], "%s", n, 1)
}
