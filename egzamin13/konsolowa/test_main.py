
import unittest
from main import ZestawKosci


class TestZestawKosci(unittest.TestCase):

    def test_konstruktor_poprawne_dane(self):
        zestaw = ZestawKosci(5)

        self.assertEqual(zestaw.liczba_kosci, 5)
        self.assertEqual(zestaw.liczba_scian, 6)
        self.assertEqual(zestaw.ostatni_rzut, [])

    def test_konstruktor_niepoprawne_dane(self):
        with self.assertRaises(ValueError):
            ZestawKosci(0)

        with self.assertRaises(ValueError):
            ZestawKosci(11)

        with self.assertRaises(ValueError):
            ZestawKosci(5, 7)

    def test_rzut_zakres_wartosci(self):
        zestaw = ZestawKosci(10)

        for i in range(1000):
            wyniki = zestaw.rzuc()

            self.assertEqual(len(wyniki), 10)

            for wynik in wyniki:
                self.assertGreaterEqual(wynik, 1)
                self.assertLessEqual(wynik, 6)

    def test_punkty_z_powtorzeniami(self):
        zestaw = ZestawKosci(5)
        zestaw.ostatni_rzut = [1, 2, 2, 5, 1]

        self.assertEqual(zestaw.policz_punkty(), 6)

    def test_punkty_bez_powtorzen(self):
        zestaw = ZestawKosci(5)
        zestaw.ostatni_rzut = [1, 2, 3, 4, 5]

        self.assertEqual(zestaw.policz_punkty(), 0)

    def test_punkty_wszystkie_takie_same(self):
        zestaw = ZestawKosci(5)
        zestaw.ostatni_rzut = [6, 6, 6, 6, 6]

        self.assertEqual(zestaw.policz_punkty(), 30)


if __name__ == "__main__":
    unittest.main()
