using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace kosci___panel_gracza
{
    internal static class SzyfrVigenere
    {
        public static string Szyfruj(string tekst, string klucz)
        {
            char baza;
            string wynik = "";
            int j = 0;

            foreach (char z in tekst)
            {
                if (z >= 'A' && z <= 'Z')
                {
                    baza = 'A';
                }
                else if (z >= 'a' && z <= 'z')
                {
                    baza = 'a';
                }
                else
                {
                    wynik += z;
                    continue;
                }

                int k = char.ToUpper(klucz[j % klucz.Length]) - 'A';
                wynik += (char)(baza + (z - baza + k) % 26);
                j += 1;

            }

            return wynik;


        }

        public static string Odszyfruj(string szyfrogram, string klucz)
        {
            char baza;
            string wynik = "";
            int j = 0;

            foreach (char z in szyfrogram)
            {
                if (z >= 'A' && z <= 'Z')
                {
                    baza = 'A';
                }
                else if (z >= 'a' && z <= 'z')
                {
                    baza = 'a';
                }
                else
                {
                    wynik += z;
                    continue;
                }

                int k = char.ToUpper(klucz[j % klucz.Length]) - 'A';
                wynik += (char)(baza + (z - baza - k + 26) % 26);
                j += 1;

            }

            return wynik;
        }


        public static bool CzyPoprawnyKlucz(string klucz)
        {
            if (klucz.Length < 3 && klucz.Length > 10)
            {
                return false;
            }

            foreach (char z in klucz)
            {
                if (!((z >= 'A' && z <= 'Z') || (z >= 'a' && z <= 'z')))
                {
                    return false;
                }
            }

            return true;




        }
    }
}
