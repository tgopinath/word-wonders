/**
 * Tamil names for words, keyed by word id. Only everyday words with one clear,
 * commonly used Tamil name are listed; words without a certain translation
 * (e.g. Flamingo, Ladybug, Octopus, Kettle) are deliberately left out and show
 * English only. Common loanwords (கார், பென்சில்) are used where that is what
 * Tamil-speaking children actually say. Letters A–Z have no entry.
 */
export const TAMIL: Record<string, string> = {
  // Fruits
  'fruits-apple': 'ஆப்பிள்', 'fruits-banana': 'வாழைப்பழம்', 'fruits-orange': 'ஆரஞ்சு', 'fruits-mango': 'மாம்பழம்',
  'fruits-grapes': 'திராட்சை', 'fruits-watermelon': 'தர்பூசணி', 'fruits-pineapple': 'அன்னாசிப்பழம்', 'fruits-papaya': 'பப்பாளி',
  'fruits-guava': 'கொய்யா', 'fruits-pomegranate': 'மாதுளை', 'fruits-lemon': 'எலுமிச்சை',
  // Vegetables
  'vegetables-carrot': 'கேரட்', 'vegetables-tomato': 'தக்காளி', 'vegetables-potato': 'உருளைக்கிழங்கு', 'vegetables-onion': 'வெங்காயம்',
  'vegetables-corn': 'சோளம்', 'vegetables-cucumber': 'வெள்ளரிக்காய்', 'vegetables-eggplant': 'கத்தரிக்காய்', 'vegetables-pepper': 'குடைமிளகாய்',
  'vegetables-garlic': 'பூண்டு', 'vegetables-peas': 'பட்டாணி', 'vegetables-mushroom': 'காளான்',
  // Animals
  'animals-lion': 'சிங்கம்', 'animals-elephant': 'யானை', 'animals-rabbit': 'முயல்', 'animals-monkey': 'குரங்கு',
  'animals-dog': 'நாய்', 'animals-cat': 'பூனை', 'animals-cow': 'பசு', 'animals-horse': 'குதிரை',
  'animals-tiger': 'புலி', 'animals-giraffe': 'ஒட்டகச்சிவிங்கி', 'animals-zebra': 'வரிக்குதிரை', 'animals-bear': 'கரடி',
  // Birds
  'birds-parrot': 'கிளி', 'birds-owl': 'ஆந்தை', 'birds-peacock': 'மயில்', 'birds-duck': 'வாத்து', 'birds-eagle': 'கழுகு',
  'birds-chicken': 'கோழி', 'birds-swan': 'அன்னம்', 'birds-crow': 'காகம்', 'birds-sparrow': 'சிட்டுக்குருவி', 'birds-pigeon': 'புறா',
  // Insects and small creatures
  'insects-butterfly': 'பட்டாம்பூச்சி', 'insects-bee': 'தேனீ', 'insects-ant': 'எறும்பு', 'insects-spider': 'சிலந்தி',
  'insects-caterpillar': 'கம்பளிப்பூச்சி', 'insects-mosquito': 'கொசு', 'insects-grasshopper': 'வெட்டுக்கிளி', 'insects-snail': 'நத்தை',
  'insects-dragonfly': 'தட்டான்', 'insects-beetle': 'வண்டு', 'insects-worm': 'புழு',
  // Sea animals
  'sea-fish': 'மீன்', 'sea-whale': 'திமிங்கலம்', 'sea-shark': 'சுறா', 'sea-crab': 'நண்டு', 'sea-turtle': 'ஆமை',
  'sea-starfish': 'நட்சத்திர மீன்', 'sea-shrimp': 'இறால்',
  // Body parts
  'body-eye': 'கண்', 'body-ear': 'காது', 'body-nose': 'மூக்கு', 'body-mouth': 'வாய்', 'body-hand': 'கை', 'body-foot': 'பாதம்',
  'body-leg': 'கால்', 'body-teeth': 'பற்கள்', 'body-hair': 'முடி', 'body-tongue': 'நாக்கு', 'body-brain': 'மூளை', 'body-heart': 'இதயம்',
  // Colours
  'colors-red': 'சிவப்பு', 'colors-blue': 'நீலம்', 'colors-green': 'பச்சை', 'colors-yellow': 'மஞ்சள்', 'colors-orange': 'ஆரஞ்சு',
  'colors-purple': 'ஊதா', 'colors-pink': 'இளஞ்சிவப்பு', 'colors-brown': 'பழுப்பு', 'colors-black': 'கருப்பு', 'colors-white': 'வெள்ளை',
  'colors-grey': 'சாம்பல்', 'colors-gold': 'தங்கம்',
  // Shapes
  'shapes-circle': 'வட்டம்', 'shapes-square': 'சதுரம்', 'shapes-triangle': 'முக்கோணம்', 'shapes-star': 'நட்சத்திரம்',
  'shapes-heart': 'இதயம்', 'shapes-rectangle': 'செவ்வகம்', 'shapes-oval': 'நீள்வட்டம்', 'shapes-crescent': 'பிறை',
  'shapes-cube': 'கனசதுரம்', 'shapes-cone': 'கூம்பு', 'shapes-sphere': 'கோளம்',
  // Numbers
  'numbers-zero': 'பூஜ்ஜியம்', 'numbers-one': 'ஒன்று', 'numbers-two': 'இரண்டு', 'numbers-three': 'மூன்று', 'numbers-four': 'நான்கு',
  'numbers-five': 'ஐந்து', 'numbers-six': 'ஆறு', 'numbers-seven': 'ஏழு', 'numbers-eight': 'எட்டு', 'numbers-nine': 'ஒன்பது',
  'numbers-ten': 'பத்து', 'numbers-hundred': 'நூறு',
  // Vehicles
  'vehicles-car': 'கார்', 'vehicles-bus': 'பேருந்து', 'vehicles-train': 'ரயில்', 'vehicles-airplane': 'விமானம்', 'vehicles-boat': 'படகு',
  'vehicles-bicycle': 'மிதிவண்டி', 'vehicles-truck': 'லாரி', 'vehicles-ship': 'கப்பல்', 'vehicles-rocket': 'ராக்கெட்',
  'vehicles-fire-engine': 'தீயணைப்பு வண்டி', 'vehicles-ambulance': 'ஆம்புலன்ஸ்',
  // Household
  'household-bed': 'கட்டில்', 'household-chair': 'நாற்காலி', 'household-door': 'கதவு', 'household-window': 'ஜன்னல்',
  'household-lamp': 'விளக்கு', 'household-clock': 'கடிகாரம்', 'household-television': 'தொலைக்காட்சி', 'household-mirror': 'கண்ணாடி',
  'household-pillow': 'தலையணை', 'household-fan': 'விசிறி',
  // Kitchen
  'kitchen-spoon': 'கரண்டி', 'kitchen-plate': 'தட்டு', 'kitchen-cup': 'கோப்பை', 'kitchen-bowl': 'கிண்ணம்', 'kitchen-pot': 'பானை',
  'kitchen-knife': 'கத்தி', 'kitchen-jar': 'ஜாடி',
  // School
  'school-pencil': 'பென்சில்', 'school-book': 'புத்தகம்', 'school-bag': 'பை', 'school-eraser': 'அழிப்பான்', 'school-scissors': 'கத்தரிக்கோல்',
  'school-ruler': 'அளவுகோல்', 'school-teacher': 'ஆசிரியர்', 'school-desk': 'மேசை', 'school-glue': 'பசை', 'school-paintbrush': 'தூரிகை',
  // Clothes
  'clothes-shirt': 'சட்டை', 'clothes-shoes': 'காலணிகள்', 'clothes-socks': 'காலுறைகள்', 'clothes-hat': 'தொப்பி', 'clothes-cap': 'தொப்பி',
  'clothes-gloves': 'கையுறைகள்', 'clothes-skirt': 'பாவாடை',
  // Food and drinks
  'food-bread': 'ரொட்டி', 'food-milk': 'பால்', 'food-water': 'தண்ணீர்', 'food-rice': 'அரிசி', 'food-egg': 'முட்டை', 'food-cake': 'கேக்',
  'food-juice': 'பழச்சாறு', 'food-ice-cream': 'ஐஸ்கிரீம்', 'food-honey': 'தேன்',
  // Nature
  'nature-tree': 'மரம்', 'nature-flower': 'பூ', 'nature-sun': 'சூரியன்', 'nature-moon': 'நிலா', 'nature-mountain': 'மலை',
  'nature-river': 'ஆறு', 'nature-leaf': 'இலை', 'nature-grass': 'புல்', 'nature-rock': 'பாறை', 'nature-sky': 'வானம்',
  'nature-sea': 'கடல்', 'nature-seed': 'விதை',
  // Weather
  'weather-rainbow': 'வானவில்', 'weather-lightning': 'மின்னல்', 'weather-hot': 'சூடு', 'weather-cold': 'குளிர்', 'weather-fog': 'பனிமூட்டம்',
  'weather-umbrella': 'குடை',
  // Occupations
  'occupations-doctor': 'மருத்துவர்', 'occupations-teacher': 'ஆசிரியர்', 'occupations-farmer': 'விவசாயி', 'occupations-chef': 'சமையல்காரர்',
  'occupations-firefighter': 'தீயணைப்பு வீரர்', 'occupations-police-officer': 'காவல் அதிகாரி', 'occupations-pilot': 'விமானி',
  'occupations-astronaut': 'விண்வெளி வீரர்', 'occupations-artist': 'ஓவியர்', 'occupations-singer': 'பாடகர்', 'occupations-scientist': 'விஞ்ஞானி',
  // Sports
  'sports-football': 'கால்பந்து', 'sports-cricket': 'கிரிக்கெட்', 'sports-basketball': 'கூடைப்பந்து', 'sports-tennis': 'டென்னிஸ்',
  'sports-swimming': 'நீச்சல்', 'sports-running': 'ஓட்டம்', 'sports-badminton': 'பூப்பந்து', 'sports-volleyball': 'கைப்பந்து',
  'sports-boxing': 'குத்துச்சண்டை',
  // Emotions (the feeling as a noun, the way Tamil picture books name it)
  'emotions-happy': 'மகிழ்ச்சி', 'emotions-sad': 'சோகம்', 'emotions-angry': 'கோபம்', 'emotions-scared': 'பயம்',
  'emotions-surprised': 'ஆச்சரியம்', 'emotions-tired': 'சோர்வு', 'emotions-shy': 'வெட்கம்', 'emotions-proud': 'பெருமை', 'emotions-calm': 'அமைதி',
  // Action words (the command form a child hears)
  'actions-run': 'ஓடு', 'actions-jump': 'குதி', 'actions-eat': 'சாப்பிடு', 'actions-drink': 'குடி', 'actions-sleep': 'தூங்கு',
  'actions-read': 'படி', 'actions-write': 'எழுது', 'actions-swim': 'நீந்து', 'actions-climb': 'ஏறு', 'actions-dance': 'ஆடு',
  'actions-sing': 'பாடு', 'actions-clap': 'கைதட்டு',
  // Opposites
  'opposites-big': 'பெரிய', 'opposites-small': 'சிறிய', 'opposites-hot': 'சூடு', 'opposites-cold': 'குளிர்', 'opposites-up': 'மேலே',
  'opposites-down': 'கீழே', 'opposites-day': 'பகல்',
  // Everyday objects
  'everyday-key': 'சாவி', 'everyday-phone': 'கைபேசி', 'everyday-toothbrush': 'பல் துலக்கி', 'everyday-soap': 'சோப்பு',
  'everyday-towel': 'துண்டு', 'everyday-comb': 'சீப்பு', 'everyday-watch': 'கைக்கடிகாரம்', 'everyday-glasses': 'மூக்குக் கண்ணாடி',
  'everyday-ball': 'பந்து', 'everyday-box': 'பெட்டி', 'everyday-balloon': 'பலூன்',
}
